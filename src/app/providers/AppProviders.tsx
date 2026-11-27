import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import AuthProvider from "../../features/auth/context/AuthProvider";
import ThemeProvider from "./ThemeProvider.";


const queryClient = new QueryClient();

function AppProviders({ children }: { children: React.ReactNode }) {
  return (
    <QueryClientProvider client={queryClient}>
      <ThemeProvider>
      <AuthProvider>
         {children}
      </AuthProvider>
      </ThemeProvider>
    </QueryClientProvider>
  );
}

export default AppProviders;