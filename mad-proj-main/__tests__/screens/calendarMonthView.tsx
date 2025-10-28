import CalendarMonthView from "@/app/calendarMonthView";
import { fireEvent, render, waitFor } from "@testing-library/react-native";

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
jest.mock("expo-router", () => ({
  useRouter: () => ({
    push: mockRouterPush,
    replace: jest.fn(),
  }),
}));

jest.mock("@/firebase/firebaseConfig", () => ({
  auth: {}
}));

jest.mock("@/context/ThemeContext", () => ({
  useBinaryTheme: () => "light",
}));

jest.mock("@/components/StyledStatusBar", () => {
  return () => {};
});

const mockFirestoreCollection = jest.fn();
const mockFirestoreGetDocs = jest.fn().mockResolvedValue({
  docs: []
});
const mockFirestoreQuery = jest.fn();
const mockFirestoreWhere = jest.fn();
jest.mock("firebase/firestore", () => ({
  collection: (...args: any[]) => mockFirestoreCollection(...args),
  getDocs: async (...args: any[]) => mockFirestoreGetDocs(...args),
  query: (...args: any[]) => mockFirestoreQuery(...args),
  where: (...args: any[]) => mockFirestoreWhere(...args),
}));

describe("<CalendarMonthView />", () => {
  beforeAll(() => {
    jest.useFakeTimers({now: new Date("2025-05-02T00:00:00Z")});
  });
  afterEach(() => {
    jest.clearAllMocks();
  })
  afterAll(() => {
    jest.useRealTimers();
  });
  it("renders correct month", async () => {
    const screen = render(<CalendarMonthView/>);

    await waitFor(() => {
      expect(screen.getByText(/may/i)).not.toBeNull();
    });
  });
  it("navigates to previous month when previous-month button is pressed", async () => {
    const screen = render(<CalendarMonthView />);

    const btn = screen.getByTestId("viewPreviousMonth");

    fireEvent.press(btn);

    await waitFor(() => {
      expect(screen.getByText(/april/i)).not.toBeNull();
    }, {
      timeout: 2000
    });
  });
  it("navigates to next month when next-month button is pressed", async () => {
    const screen = render(<CalendarMonthView />);

    const btn = screen.getByTestId("viewNextMonth");

    fireEvent.press(btn);

    await waitFor(() => {
      expect(screen.getByText(/june/i)).not.toBeNull();
    }, {
      timeout: 2000
    });
  });
  it("navigates to day view on day clicked", async () => {
    const screen = render(<CalendarMonthView />);

    const day5 = screen.getByA11yHint(/day *5/i);
    fireEvent.press(day5);

    await waitFor(() => {
      expect(mockRouterPush).toHaveBeenCalled();
    });
  });
});
