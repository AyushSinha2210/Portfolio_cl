import { AppProvider } from "@/components/providers/AppProvider";
import { Site } from "@/components/Site";

export default function Home() {
  return (
    <AppProvider>
      <Site />
    </AppProvider>
  );
}
