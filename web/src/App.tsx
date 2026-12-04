import "@mantine/core/styles.css";
import { MantineProvider } from "@mantine/core";
import { Route, Routes } from "react-router";

import { MainPage } from "./pages/MainPage";
import { BookingPage } from "./pages/BookingPage";
import { OwnerPage } from "./pages/OwnerPage";

export default function App() {
  return (
    <MantineProvider>
      <Routes>
        <Route path="/" element={<MainPage />} />
        <Route path="/event-types/:id" element={<BookingPage />} />
        <Route path="/owner" element={<OwnerPage />} />
      </Routes>
    </MantineProvider>
  );
}
