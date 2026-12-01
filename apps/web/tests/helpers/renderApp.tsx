import { render } from "@testing-library/react";
import { MemoryRouter } from "react-router";
import { AppProviders } from "../../src/AppProviders";
import { AppRoutes } from "../../src/router";

/** Renders the whole app at a web address, like opening that page in the browser. */
export function renderApp(path = "/") {
  return render(
    <AppProviders>
      <MemoryRouter initialEntries={[path]}>
        <AppRoutes />
      </MemoryRouter>
    </AppProviders>,
  );
}
