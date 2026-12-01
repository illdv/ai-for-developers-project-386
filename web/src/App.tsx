import "@mantine/core/styles.css";
import { MantineProvider, Title } from "@mantine/core";

export default function App() {
  return (
    <MantineProvider>
      <Title>Календарь звонков</Title>
    </MantineProvider>
  );
}
