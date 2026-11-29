import Shell from "./component/layout/Shell";
export default function WebsiteLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return <Shell>{children}</Shell>;
}
