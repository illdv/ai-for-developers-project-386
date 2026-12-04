import { render, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { MemoryRouter } from "react-router";
import { describe, expect, it } from "vitest";

import App from "./App";

function renderApp(initialRoute = "/") {
  return render(
    <MemoryRouter initialEntries={[initialRoute]}>
      <App />
    </MemoryRouter>,
  );
}

describe("каталог типов встреч", () => {
  it("показывает каталог: имя владельца и карточки всех типов", () => {
    renderApp();

    expect(screen.getByRole("heading", { level: 1, name: "Kirill" })).toBeInTheDocument();

    const intro = screen.getByRole("link", { name: /Вступительный звонок/ });
    expect(
      within(intro).getByRole("heading", { level: 2, name: "Вступительный звонок" }),
    ).toBeInTheDocument();
    expect(
      within(intro).getByText(
        "Короткий вступительный звонок, чтобы познакомиться и обсудить задачи.",
      ),
    ).toBeInTheDocument();
    expect(within(intro).getByText("30 мин")).toBeInTheDocument();

    const halfHour = screen.getByRole("link", { name: /Встреча на 30 минут/ });
    expect(
      within(halfHour).getByRole("heading", { level: 2, name: "Встреча на 30 минут" }),
    ).toBeInTheDocument();
    expect(within(halfHour).getByText("30 мин")).toBeInTheDocument();

    const short = screen.getByRole("link", { name: /Встреча на 15 минут/ });
    expect(
      within(short).getByRole("heading", { level: 2, name: "Встреча на 15 минут" }),
    ).toBeInTheDocument();
    expect(within(short).getByText("15 мин")).toBeInTheDocument();
  });

  it("возвращает со страницы записи в каталог", async () => {
    const user = userEvent.setup();
    renderApp("/event-types/1");

    await user.click(screen.getByRole("link", { name: "← Каталог" }));

    expect(screen.getByRole("heading", { level: 1, name: "Kirill" })).toBeInTheDocument();
  });

  it("ведёт с карточки на страницу записи выбранного типа", async () => {
    const user = userEvent.setup();
    renderApp();

    await user.click(screen.getByRole("link", { name: /Вступительный звонок/ }));

    expect(
      screen.getByRole("heading", { level: 1, name: "Вступительный звонок" }),
    ).toBeInTheDocument();
    expect(
      screen.getByText("Календарь и форма записи появятся на следующем этапе"),
    ).toBeInTheDocument();
  });

  it("сообщает, что тип встречи не найден", () => {
    renderApp("/event-types/999");

    expect(
      screen.getByRole("heading", { level: 1, name: "Тип встречи не найден" }),
    ).toBeInTheDocument();
  });
});
