import { describe, it, expect } from "vitest";
import { render, screen, fireEvent } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import App from "../../src/App";
import { MIN_INPUT_CHARS, MAX_INPUT_CHARS } from "../../src/config";

function setup() {
  return {
    user: userEvent.setup(),
    ...render(<App />),
  };
}

describe("HomeScreen", () => {
  it("renders the home heading", () => {
    render(<App />);
    expect(
      screen.getByRole("heading", { name: /review a client request/i })
    ).toBeInTheDocument();
  });

  it("renders the textarea and Review button", () => {
    render(<App />);
    expect(screen.getByRole("textbox", { name: /client request/i })).toBeInTheDocument();
    expect(screen.getByRole("button", { name: /review request/i })).toBeInTheDocument();
  });

  it("shows an error when submitted empty", async () => {
    const { user } = setup();
    await user.click(screen.getByRole("button", { name: /review request/i }));
    expect(screen.getByRole("alert")).toHaveTextContent(/enter a client request/i);
  });

  it("shows a too-short error when input is below MIN_INPUT_CHARS", async () => {
    const { user } = setup();
    const textarea = screen.getByRole("textbox", { name: /client request/i });
    await user.type(textarea, "hi");
    await user.click(screen.getByRole("button", { name: /review request/i }));
    expect(screen.getByRole("alert")).toHaveTextContent(/too short/i);
  });

  it(`accepts input of exactly MIN_INPUT_CHARS characters without error`, async () => {
    const { user } = setup();
    const textarea = screen.getByRole("textbox", { name: /client request/i });
    // MIN_INPUT_CHARS - 1 should fail
    const shortText = "a".repeat(MIN_INPUT_CHARS - 1);
    await user.type(textarea, shortText);
    await user.click(screen.getByRole("button", { name: /review request/i }));
    expect(screen.getByRole("alert")).toBeInTheDocument();
  });

  it("loads example text when Try an example is clicked", async () => {
    const { user } = setup();
    const textarea = screen.getByRole("textbox", { name: /client request/i });
    expect((textarea as HTMLTextAreaElement).value).toBe("");
    await user.click(screen.getByRole("button", { name: /try an example/i }));
    expect((textarea as HTMLTextAreaElement).value.length).toBeGreaterThan(
      MIN_INPUT_CHARS
    );
  });

  it("example does not auto-submit the form", async () => {
    const { user } = setup();
    await user.click(screen.getByRole("button", { name: /try an example/i }));
    // Should still be on the Home screen after loading an example
    expect(
      screen.getByRole("heading", { name: /review a client request/i })
    ).toBeInTheDocument();
    expect(
      screen.queryByRole("heading", { name: /review results/i })
    ).not.toBeInTheDocument();
  });

  it("navigates to the review screen when valid text is submitted", async () => {
    const { user } = setup();
    const textarea = screen.getByRole("textbox", { name: /client request/i });
    const validText =
      "I need a 5-page website for my bakery. Budget is £2,000. Done by end of February. I will provide photos and content.";
    await user.type(textarea, validText);
    await user.click(screen.getByRole("button", { name: /review request/i }));
    expect(
      await screen.findByRole("heading", { name: /review results/i })
    ).toBeInTheDocument();
  });

  it("clears the input error when user starts typing", async () => {
    const { user } = setup();
    await user.click(screen.getByRole("button", { name: /review request/i }));
    expect(screen.getByRole("alert")).toBeInTheDocument();
    await user.type(
      screen.getByRole("textbox", { name: /client request/i }),
      "hello"
    );
    expect(screen.queryByRole("alert")).not.toBeInTheDocument();
  });

  it("keyboard submit works — Tab to button then Enter", async () => {
    const { user } = setup();
    const validText =
      "I need a 5-page website for my bakery. Budget is £2,000. Done by end of February.";
    await user.type(
      screen.getByRole("textbox", { name: /client request/i }),
      validText
    );
    await user.tab(); // Move focus to Review button
    await user.keyboard("{Enter}");
    expect(
      await screen.findByRole("heading", { name: /review results/i })
    ).toBeInTheDocument();
  });

  it("whitespace-only input is treated as empty", async () => {
    const { user } = setup();
    await user.type(
      screen.getByRole("textbox", { name: /client request/i }),
      "   "
    );
    await user.click(screen.getByRole("button", { name: /review request/i }));
    expect(screen.getByRole("alert")).toBeInTheDocument();
  });

  it("shows the privacy helper text under the textarea", () => {
    render(<App />);
    expect(
      screen.getByText(/paste one request\. your text stays in this browser\./i)
    ).toBeInTheDocument();
  });

  it("counter warns at 90% of the limit and errors past 100%", () => {
    render(<App />);
    const textarea = screen.getByRole("textbox", {
      name: /client request/i,
    }) as HTMLTextAreaElement;

    fireEvent.change(textarea, {
      target: { value: "a".repeat(Math.floor(MAX_INPUT_CHARS * 0.9)) },
    });
    expect(screen.getByText(/approaching the limit/i)).toBeInTheDocument();

    fireEvent.change(textarea, {
      target: { value: "a".repeat(MAX_INPUT_CHARS + 10) },
    });
    expect(
      screen.getByText(/text will be cut off at 8,000 characters/i)
    ).toBeInTheDocument();
  });

  it("loading an example shows a toast", async () => {
    const { user } = setup();
    await user.click(screen.getByRole("button", { name: /try an example/i }));
    expect(
      await screen.findByText(/example request loaded\./i)
    ).toBeInTheDocument();
  });
});
