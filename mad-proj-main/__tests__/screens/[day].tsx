import Screen from "@/app/calendar/[day]";
import { render, fireEvent, waitFor } from "@testing-library/react-native";
import type { RenderAPI } from "@testing-library/react-native";
import { act } from "react-test-renderer";
import colors from "@/assets/colors";

jest.mock("react-native-safe-area-context", () => require("react-native-safe-area-context/jest/mock").default);
jest.mock("@expo/vector-icons/Ionicons", () => {
  const React = require("react");
  const { Text } = require("react-native");
  const Ionicons = (props: any) => <Text {...props}>{props.name}</Text>;
  Ionicons.Button = (props: any) => <Text {...props}>{props.name}</Text>;
  return {
    __esModule: true,
    default: Ionicons,
  };
});

const mockRouterPush = jest.fn();
const mockRouterBack = jest.fn();

jest.mock("expo-router", () => ({
  useRouter: () => ({
    push: mockRouterPush,
    back: mockRouterBack,
  }),
  useLocalSearchParams: () => ({
    day: "2025-05-26",
  }),
}));

jest.mock("@/components/StyledStatusBar", () => {
  return () => null;
});

jest.mock("@/firebase/firebaseConfig", () => ({
  db: {}, // fake object so it doesn't explode
}));


const mockUseBinaryTheme = jest.fn(() => "light");
jest.mock("@/context/ThemeContext", () => ({
  useBinaryTheme: () => mockUseBinaryTheme(),
}));



describe("<Screen /> - Calendar Day View", () => {
  beforeAll(() => {
    jest.useFakeTimers({ now: new Date("2025-05-26T10:00:00Z") });
  });
  afterEach(() => {
    jest.clearAllMocks();
  });
  afterAll(() => {
    jest.useRealTimers();
  });

  it("renders with correct date and title", async () => {
    const screen = render(<Screen />);
    await waitFor(() => {
      expect(screen.getByText(/Day view/i)).toBeTruthy();
      expect(screen.getByText(/Mon 26\/5\/25/i)).toBeTruthy();
    });
  });

  it("renders title in light theme with correct color", async () => {
    mockUseBinaryTheme.mockReturnValueOnce("light");
    const screen = render(<Screen />);
    const themedColor = colors.light.onBackground;

    await waitFor(() => {
      const title = screen.getByText("Day view");
      expect(title).toHaveStyle({ color: themedColor });
    });
  });

  it("renders title in dark theme with correct color", async () => {
    mockUseBinaryTheme.mockReturnValueOnce("dark");
    const screen = render(<Screen />);
    const themedColor = colors.dark.onBackground;

    await waitFor(() => {
      const title = screen.getByText("Day view");
      expect(title).toHaveStyle({ color: themedColor });
    });
  });

  it("navigates to previous day", async () => {
    const screen = render(<Screen />);
    const btn = screen.getByTestId("caret-back-sharp");
    fireEvent.press(btn);
    await waitFor(() => {
      expect(mockRouterPush).toHaveBeenCalledWith("/calendar/2025-05-25");
    });
  });

  it("navigates to next day", async () => {
    const screen = render(<Screen />);
    const btn = screen.getByTestId("caret-forward-sharp");
    fireEvent.press(btn);
    await waitFor(() => {
      expect(mockRouterPush).toHaveBeenCalledWith("/calendar/2025-05-27");
    });
  });

  it("navigates back when back button pressed", async () => {
    const screen = render(<Screen />);
    const backBtn = screen.getByTestId("arrow-back-sharp");
    fireEvent.press(backBtn);
    expect(mockRouterBack).toHaveBeenCalled();
  });


});
