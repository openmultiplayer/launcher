use once_cell::sync::Lazy;
use std::collections::HashMap;
use std::io::{BufRead, Write};
use std::net::{TcpListener, TcpStream};
use std::sync::atomic::{AtomicBool, AtomicU64, Ordering};
use std::sync::{Arc, Mutex, OnceLock};
use std::thread;
use tauri::{AppHandle, Manager, WindowBuilder, WindowUrl};

use crate::constants::*;

struct GameClient {
    stream: TcpStream,
    overlay_window_id: Option<u32>,
    connection_id: u64,
}

type SharedClients = Arc<Mutex<HashMap<i32, GameClient>>>;

static GAME_CLIENTS: Lazy<SharedClients> = Lazy::new(|| Arc::new(Mutex::new(HashMap::new())));

static IPC_HANDLE: OnceLock<AppHandle> = OnceLock::new();
static IPC_STARTED: AtomicBool = AtomicBool::new(false);
static NEXT_CONNECTION_ID: AtomicU64 = AtomicU64::new(1);

pub fn init_ipc(app_handle: AppHandle) {
    let _ = IPC_HANDLE.set(app_handle);
}

pub fn ensure_listening() {
    if IPC_STARTED
        .compare_exchange(false, true, Ordering::SeqCst, Ordering::SeqCst)
        .is_err()
    {
        return;
    }
    if let Some(handle) = IPC_HANDLE.get() {
        listen_for_ipc(handle.clone());
    }
}

fn overlay_window_label(pid: i32) -> String {
    format!("omp_overlay_window:{}", pid)
}

#[cfg(windows)]
fn overlay_window_id(window: &tauri::Window) -> Option<u32> {
    // The game client is 32-bit. Windows handles are interoperable across bitness
    // using their lower 32 bits.
    window
        .hwnd()
        .ok()
        .map(|hwnd| hwnd.0 as u32)
        .filter(|id| *id != 0)
}

#[cfg(not(windows))]
fn overlay_window_id(_window: &tauri::Window) -> Option<u32> {
    None
}

fn is_current_client(pid: i32, connection_id: u64) -> bool {
    GAME_CLIENTS
        .lock()
        .ok()
        .and_then(|clients| {
            clients
                .get(&pid)
                .map(|client| client.connection_id == connection_id)
        })
        .unwrap_or(false)
}

fn send_overlay_window_id(pid: i32, connection_id: u64, id: Option<u32>) {
    if let Ok(mut clients) = GAME_CLIENTS.lock() {
        if let Some(client) = clients.get_mut(&pid) {
            if client.connection_id != connection_id {
                return;
            }
            client.overlay_window_id = id;
            let window_id = client.overlay_window_id.unwrap_or(0);
            if let Err(error) = writeln!(client.stream, "overlay_window_id:{}", window_id) {
                log::warn!("Failed to send overlay HWND to game {}: {}", pid, error);
            }
        }
    }
}

fn create_overlay_window(app: &tauri::AppHandle, pid: i32) -> Option<u32> {
    let label = overlay_window_label(pid);
    if let Some(window) = app.get_window(&label) {
        if crate::wine_overlay::reopen(&window) {
            return overlay_window_id(&window);
        }
        // Under Wine it is still closing (wine_overlay.rs): wait for it to go,
        // then build a new one, rather than handing the game a dying window
        for _ in 0..50 {
            if app.get_window(&label).is_none() {
                break;
            }
            std::thread::sleep(std::time::Duration::from_millis(20));
        }
        if let Some(window) = app.get_window(&label) {
            log::warn!("Overlay window for game {} is still closing", pid);
            return overlay_window_id(&window);
        }
    }

    let mut builder = WindowBuilder::new(
        app,
        label.as_str(),
        WindowUrl::App(format!("index.html?attached_id={}", pid).into()),
    );
    if let Some(args) = crate::wine::browser_args() {
        builder = builder.additional_browser_args(&args);
    }

    // Under Wine nothing stops a new window from taking the foreground, and the
    // full-screen game minimises when it loses it (wine_overlay.rs)
    let focused = !crate::wine::is_wine();

    match builder
        .transparent(true)
        .decorations(false)
        .always_on_top(false)
        .resizable(false)
        .visible(false)
        .focused(focused)
        .position(-10000.0, -10000.0)
        .skip_taskbar(true)
        .disable_file_drop_handler()
        .build()
    {
        Ok(window) => {
            let _ = window.set_title(&label);
            crate::wine_overlay::attach(&window, pid);
            overlay_window_id(&window)
        }
        Err(err) => {
            log::error!("Failed to create overlay window for game {}: {}", pid, err);
            None
        }
    }
}

/// True when the TCP peer of `stream` is the process `pid`.
///
/// On Windows the owner comes from the TCP connection table, so a process cannot claim the PID of
/// another process. Under Wine the table may be empty; then the claim is accepted as before, which
/// means the check does not protect Wine users yet (see the PR description).
fn peer_is_process(stream: &TcpStream, pid: u32) -> bool {
    #[cfg(windows)]
    {
        match peer_owner_pid(stream) {
            Some(owner) => owner == pid,
            None => crate::wine::is_wine(),
        }
    }
    #[cfg(not(windows))]
    {
        let _ = (stream, pid);
        true
    }
}

#[cfg(windows)]
fn peer_owner_pid(stream: &TcpStream) -> Option<u32> {
    use std::net::SocketAddr;
    use windows_sys::Win32::NetworkManagement::IpHelper::{
        GetExtendedTcpTable, MIB_TCPROW_OWNER_PID, MIB_TCPTABLE_OWNER_PID,
        TCP_TABLE_OWNER_PID_CONNECTIONS,
    };

    const AF_INET_FAMILY: u32 = 2;

    let SocketAddr::V4(peer) = stream.peer_addr().ok()? else {
        return None;
    };
    // Port fields of the table keep network byte order in the low 16 bits.
    let peer_port = peer.port().to_be() as u32;
    let local_addr = u32::from_ne_bytes(peer.ip().octets());
    let ipc_port = IPC_PORT.to_be() as u32;

    let mut size: u32 = 0;
    unsafe {
        GetExtendedTcpTable(
            std::ptr::null_mut(),
            &mut size,
            0,
            AF_INET_FAMILY,
            TCP_TABLE_OWNER_PID_CONNECTIONS,
            0,
        );
    }
    if size == 0 {
        return None;
    }
    // u64 storage keeps the buffer 8-byte aligned for the table header.
    let mut buf = vec![0u64; (size as usize + 7) / 8];
    let rc = unsafe {
        GetExtendedTcpTable(
            buf.as_mut_ptr() as *mut _,
            &mut size,
            0,
            AF_INET_FAMILY,
            TCP_TABLE_OWNER_PID_CONNECTIONS,
            0,
        )
    };
    if rc != 0 {
        return None;
    }
    let header = buf.as_ptr() as *const MIB_TCPTABLE_OWNER_PID;
    let count = unsafe { (*header).dwNumEntries } as usize;
    let row_size = std::mem::size_of::<MIB_TCPROW_OWNER_PID>();
    if count > (size as usize).saturating_sub(std::mem::size_of::<u32>()) / row_size {
        return None;
    }
    let rows_ptr = unsafe { std::ptr::addr_of!((*header).table) as *const MIB_TCPROW_OWNER_PID };
    let rows = unsafe { std::slice::from_raw_parts(rows_ptr, count) };

    // The game's end of the connection: local = (game, peer_port), remote = (launcher, IPC_PORT).
    rows.iter()
        .find(|row| {
            (row.dwLocalPort & 0xFFFF) == peer_port
                && row.dwLocalAddr == local_addr
                && (row.dwRemotePort & 0xFFFF) == ipc_port
        })
        .map(|row| row.dwOwningPid)
}

pub fn listen_for_ipc(app_handle: AppHandle) {
    thread::spawn(move || {
        let listener = match TcpListener::bind(format!("127.0.0.1:{}", IPC_PORT)) {
            Ok(l) => l,
            Err(e) => {
                log::error!("Failed to bind to IPC port: {}", e);
                return;
            }
        };

        for stream in listener.incoming() {
            if let Ok(stream) = stream {
                let handle = app_handle.clone();

                thread::spawn(move || {
                    let connection_id = NEXT_CONNECTION_ID.fetch_add(1, Ordering::Relaxed);
                    let mut client_pid = None;
                    let Ok(stream_clone) = stream.try_clone() else {
                        log::error!("Failed to clone IPC stream");
                        return;
                    };
                    let mut reader = std::io::BufReader::new(stream_clone);
                    let mut line = String::new();
                    while let Ok(bytes) = reader.read_line(&mut line) {
                        if bytes == 0 {
                            break;
                        }

                        if line.starts_with("init:") {
                            if let Some(pid_str) = line.strip_prefix("init:") {
                                if let Ok(pid) = pid_str.trim().parse::<i32>() {
                                    // Only the process that owns this socket may register that PID, and a
                                    // live entry is never replaced by another connection (GitHub #444).
                                    if client_pid.is_none()
                                        && pid > 0
                                        && peer_is_process(&stream, pid as u32)
                                    {
                                        if let Ok(stream_clone) = stream.try_clone() {
                                            if let Ok(mut clients) = GAME_CLIENTS.lock() {
                                                let taken = clients
                                                    .get(&pid)
                                                    .map_or(false, |c| c.connection_id != connection_id);
                                                if !taken {
                                                    clients.insert(
                                                        pid,
                                                        GameClient {
                                                            stream: stream_clone,
                                                            overlay_window_id: None,
                                                            connection_id,
                                                        },
                                                    );
                                                    client_pid = Some(pid);
                                                } else {
                                                    log::warn!(
                                                        "IPC: refused to replace the live client for PID {}",
                                                        pid
                                                    );
                                                }
                                            }
                                        }
                                        if client_pid == Some(pid) {
                                            crate::wine_overlay::inject_hook(&handle, pid);
                                        }
                                        if client_pid == Some(pid) {
                                            if let Some(window) =
                                                handle.get_window(&overlay_window_label(pid))
                                            {
                                                send_overlay_window_id(
                                                    pid,
                                                    connection_id,
                                                    overlay_window_id(&window),
                                                );
                                            }
                                        }
                                    }
                                }
                            }
                        } else if line.starts_with("pos:") {
                            if let Some(coords) = line.strip_prefix("pos:") {
                                let parts: Vec<_> = coords.trim().split(',').collect();
                                if parts.len() == 5 {
                                    if let (Ok(_x), Ok(_y), Ok(w), Ok(h), Ok(pid)) = (
                                        parts[0].parse::<i32>(),
                                        parts[1].parse::<i32>(),
                                        parts[2].parse::<i32>(),
                                        parts[3].parse::<i32>(),
                                        parts[4].parse::<i32>(),
                                    ) {
                                        if client_pid != Some(pid)
                                            || !is_current_client(pid, connection_id)
                                            || w <= 0
                                            || h <= 0
                                        {
                                            line.clear();
                                            continue;
                                        }
                                        if let Some(win) =
                                            handle.get_window(&overlay_window_label(pid))
                                        {
                                            // let _ = win.set_position(tauri::PhysicalPosition {
                                            //     x: -1 * w - 1000,
                                            //     y: -1 * h - 1000,
                                            // });

                                            let _ = win.set_size(tauri::PhysicalSize {
                                                width: w as u32,
                                                height: h as u32,
                                            });
                                        }
                                    }
                                }
                            }
                        } else if line.starts_with("show_overlay:") {
                            let parts: Vec<_> = line.trim().split(':').collect();
                            if parts.len() >= 2 {
                                if let Ok(pid) = parts[1].parse::<i32>() {
                                    if client_pid == Some(pid)
                                        && is_current_client(pid, connection_id)
                                    {
                                        let id = create_overlay_window(&handle, pid);
                                        send_overlay_window_id(pid, connection_id, id);
                                    }
                                }
                            }
                        } else if line.starts_with("hide_overlay:") {
                            let parts: Vec<_> = line.trim().split(':').collect();
                            if parts.len() >= 2 {
                                if let Ok(pid) = parts[1].parse::<i32>() {
                                    if client_pid == Some(pid)
                                        && is_current_client(pid, connection_id)
                                    {
                                        let window_label = overlay_window_label(pid);
                                        if let Some(window) = handle.get_window(&window_label) {
                                            crate::wine_overlay::close(&window);
                                        } else {
                                            log::warn!(
                                                "IPC overlay window not found: {}",
                                                window_label
                                            );
                                        }
                                        if let Ok(mut clients) = GAME_CLIENTS.lock() {
                                            if let Some(client) = clients.get_mut(&pid) {
                                                client.overlay_window_id = None;
                                            }
                                        }
                                    }
                                }
                            }
                        } else if line.trim() == "get_overlay_window_id" {
                            if let Some(pid) =
                                client_pid.filter(|pid| is_current_client(*pid, connection_id))
                            {
                                let id = handle
                                    .get_window(&overlay_window_label(pid))
                                    .and_then(|window| overlay_window_id(&window));
                                send_overlay_window_id(pid, connection_id, id);
                            }
                        } else {
                            log::warn!("Unknown IPC command received: {}", line.trim());
                        }
                        line.clear();
                    }

                    if let Some(pid) = client_pid {
                        if let Ok(mut clients) = GAME_CLIENTS.lock() {
                            if clients.get(&pid).map(|client| client.connection_id)
                                == Some(connection_id)
                            {
                                clients.remove(&pid);
                            }
                        }
                    }
                });
            }
        }
    });
}

#[tauri::command]
pub fn send_message_to_game(id: i32, message: &str) -> std::result::Result<(), String> {
    let mut clients = GAME_CLIENTS.lock().map_err(|_| {
        crate::errors::LauncherError::InternalError("Failed to acquire stream lock".to_string())
            .to_string()
    })?;

    if let Some(client) = clients.get_mut(&id) {
        let full_message = format!("{}\n", message);
        client
            .stream
            .write_all(full_message.as_bytes())
            .map_err(|e| {
                crate::errors::LauncherError::Network(format!("Failed to write to stream: {}", e))
                    .to_string()
            })?;
        return Ok(());
    } else {
        log::warn!("No IPC stream found for process ID: {}", id);
        return Err(
            crate::errors::LauncherError::NotFound("no_stream_found".to_string()).to_string(),
        );
    }
}
