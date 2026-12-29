import {
  CategoryScale,
  ChartData,
  Chart as ChartJS,
  ChartOptions,
  Plugin,
  Colors,
  Legend,
  LineElement,
  LinearScale,
  PointElement,
  Title,
  Tooltip,
} from "chart.js";
import { memo, useCallback, useMemo, useRef } from "react";
import { Line } from "react-chartjs-2";
import { StyleProp, View, ViewStyle } from "react-native";
import { useTranslation } from "react-i18next";
import { PING_TIMEOUT_VALUE } from "../utils/query";
import { useServers } from "../states/servers";
import { useTheme } from "../states/theme";
import { defaultAppearance } from "../constants/defaultAppearance";

ChartJS.register(
  CategoryScale,
  LinearScale,
  PointElement,
  LineElement,
  Title,
  Tooltip,
  Legend,
  Colors
);

const MAX_PING_ELEMENTS = 25;

const chartOptions: ChartOptions<"line"> = {
  responsive: true,
  maintainAspectRatio: false,
  showLine: true,
  animation: false,
  scales: {
    y: {
      grid: {
        display: true,
        color: "#44444444",
      },
      ticks: { color: "#999", align: "center" },
    },
    x: {
      grid: {
        display: true,
        color: "#44444444",
        circular: true,
        drawTicks: false,
      },
      border: {
        display: false,
      },
    },
  },
  plugins: {
    legend: {
      display: false,
    },
    title: {
      display: false,
    },
  },
};

const labels = Array(MAX_PING_ELEMENTS).fill("");
const latestPointRadii = Array.from(
  { length: MAX_PING_ELEMENTS },
  (_, index) => (index === MAX_PING_ELEMENTS - 1 ? 3 : 0)
);

const legacyPlotBackground: Plugin<"line"> = {
  id: "legacyPlotBackground",
  beforeDraw({ chartArea, ctx }) {
    if (!chartArea) return;
    const { left, top, width, height } = chartArea;
    ctx.save();
    ctx.fillStyle = "#000";
    ctx.fillRect(left, top, width, height);
    ctx.restore();
  },
};

const legacyLineStyle = {
  borderColor: "#FF8000",
  borderWidth: 1.5,
  pointRadius: 0,
  pointHoverRadius: 2,
  pointBackgroundColor: "#FF8000",
};

interface ChartProps {
  containerStyle?: StyleProp<ViewStyle>;
}

const Chart = memo<ChartProps>(({ containerStyle }) => {
  const { selected } = useServers();
  const { isLegacy, theme, themeType } = useTheme();
  const lineColor = isLegacy ? theme.primary : "#8A73EB";
  const { t } = useTranslation();
  const selectedServerAddr = useRef<string>("");
  const sampleCount = useRef(0);
  const pingList = useRef<number[]>(Array(MAX_PING_ELEMENTS).fill(0));

  const chartStyle = useMemo(
    () => ({
      borderWidth: 2,
      borderColor: lineColor,
      hoverBackgroundColor: lineColor,
      hoverBorderColor: lineColor,
      backgroundColor: lineColor,
      pointBackgroundColor: "white",
      pointBorderColor: lineColor,
      pointBorderWidth: 2,
      pointRadius: isLegacy ? 3 : latestPointRadii,
      pointHitRadius: isLegacy ? 1 : 4,
      pointHoverRadius: isLegacy ? 3 : latestPointRadii,
      pointHoverBorderWidth: 2,
      pointHoverBackgroundColor: "white",
      pointHoverBorderColor: lineColor,
    }),
    [lineColor, isLegacy]
  );

  const resetPingData = useCallback(() => {
    pingList.current.fill(0);
    sampleCount.current = 0;
  }, []);

  const options = useMemo<ChartOptions<"line">>(() => {
    if (!isLegacy) {
      return {
        ...chartOptions,
        scales: {
          x: { display: false },
          y: {
            grid: {
              color: defaultAppearance[themeType].chartGrid,
              drawTicks: false,
            },
            border: { display: false },
            ticks: {
              color: theme.textSecondary,
              maxTicksLimit: 4,
              padding: 5,
              font: { size: 10 },
            },
          },
        },
      };
    }
    return {
      ...chartOptions,
      elements: { line: { tension: 0 }, point: { radius: 0, hitRadius: 6 } },
      scales: {
        x: { display: false },
        y: {
          beginAtZero: true,
          suggestedMax: 50,
          grid: { color: "#6F6F6F", drawTicks: false },
          border: { dash: [1, 2], display: false },
          title: {
            display: true,
            text: t("ping"),
            color: theme.textPrimary,
            font: { size: 11 },
          },
          ticks: {
            color: theme.textPrimary,
            maxTicksLimit: 5,
            padding: 3,
            font: { size: 10 },
          },
        },
      },
      plugins: {
        ...chartOptions.plugins,
        tooltip: {
          callbacks: {
            label: (ctx) =>
              ctx.parsed.y >= PING_TIMEOUT_VALUE
                ? t("legacy_timeout")
                : `${ctx.parsed.y} ms`,
          },
        },
      },
    };
  }, [isLegacy, t, theme.textPrimary, theme.textSecondary, themeType]);

  const data = useMemo(() => {
    if (selected) {
      const currentServerAddr = `${selected.ip}:${selected.port}`;

      if (selectedServerAddr.current !== currentServerAddr) {
        selectedServerAddr.current = currentServerAddr;
        resetPingData();
      }

      pingList.current.shift();
      pingList.current.push(selected.ping);
      sampleCount.current = Math.min(
        MAX_PING_ELEMENTS,
        sampleCount.current + 1
      );

      return {
        labels,
        datasets: [
          {
            data: isLegacy
              ? [
                  ...pingList.current.slice(-sampleCount.current),
                  ...Array<null>(MAX_PING_ELEMENTS - sampleCount.current).fill(
                    null
                  ),
                ]
              : [...pingList.current],
            ...chartStyle,
            ...(isLegacy && legacyLineStyle),
          },
        ],
      } as ChartData<"line", (number | null)[], string>;
    }

    return {
      labels,
      datasets: [
        {
          data: Array(MAX_PING_ELEMENTS).fill(isLegacy ? null : 0),
          ...chartStyle,
        },
      ],
    } as ChartData<"line", (number | null)[], string>;
  }, [selected?.ping, chartStyle, resetPingData, isLegacy]);

  return (
    <View style={containerStyle}>
      <Line
        options={options}
        data={data}
        plugins={isLegacy ? [legacyPlotBackground] : []}
        updateMode={isLegacy ? "none" : "active"}
      />
    </View>
  );
});

Chart.displayName = "Chart";

export default Chart;
export { chartOptions as options };
