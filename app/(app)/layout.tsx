import { Shell } from "@/components/shell/Shell";
export const dynamic = "force-dynamic"; // banner depends on runtime env
export default function AppLayout({ children }: { children: React.ReactNode }) {
  return <Shell warn={!process.env.APP_PASSWORD}>{children}</Shell>;
}
