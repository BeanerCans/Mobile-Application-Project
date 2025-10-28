import { fireEvent, render, waitFor } from "@testing-library/react-native";
import LoginScreen from "@/app/login";

jest.mock("@/components/StyledStatusBar", () => {
  return () => {};
});

jest.mock("firebase/auth", () => ({
  signInWithEmailAndPassword: jest.fn(),
}));

jest.mock("@/firebase/firebaseConfig", () => ({
  auth: {},
}));

const mockRouterReplace = jest.fn();
jest.mock("expo-router", () => ({
  useRouter: () => ({
    push: jest.fn(),
    replace: mockRouterReplace,
  }),
}));

jest.mock("@/context/ThemeContext", () => ({
  useBinaryTheme: () => "light",
}));


describe("<LoginScreen />", () => {
  afterEach(() => {
    jest.clearAllMocks();
  });

  it("renders correctly", () => {
    const screen = render(<LoginScreen />);

    expect(screen.getByTestId("emailInput")).not.toBeNull();
    expect(screen.getByTestId("passwordInput")).not.toBeNull();
    expect(screen.getByText(/(log in)|(login)/i)).not.toBeNull();
    expect(screen.getByText(/create/i)).not.toBeNull();
  });
  it("fail on empty input", () => {
    const screen = render(<LoginScreen />);

    fireEvent.press(screen.getByText(/(log in)|(login)/i));

    expect(mockRouterReplace).not.toHaveBeenCalled();
  });
  it("successful login navigates to new screen", async () => {
    const screen = render(<LoginScreen />);

    const emailInput = screen.getByTestId("emailInput");
    const passwordInput = screen.getByTestId("passwordInput");
    fireEvent.changeText(emailInput, "apptest@gmail.com");
    fireEvent.changeText(passwordInput, "apptest");

    fireEvent.press(screen.getByText(/(log in)|(login)/i));

    await waitFor(() => {
      expect(mockRouterReplace).toHaveBeenCalled();
    }, {
      timeout: 2000,
    });
  });
});
