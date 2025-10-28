//Test doesn't run, idk why. Jest says it cant load firebase or something

import Screen from "@/app/club/[clubId]";
import { render } from "@testing-library/react-native";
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
// Prevent native Linking from opening stuff
jest.mock("react-native/Libraries/Linking/Linking", () => ({
  openURL: jest.fn(),
}));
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


describe("<Screen /> - Club Page", () => {
  

  it("renders loading spinner initially", () => {
  const screen = render(<Screen />);
  expect(screen.getByText("Loading...")).toBeTruthy();
});

});
