import type { Metadata } from "next";
import "./globals.css";
export const metadata: Metadata = {
  title: "RepoLens · GitHub Project Intelligence",
  description:
    "Repository evaluation, project rubrics and evidence-backed reports.",
};
export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="en">
      <body>{children}</body>
    </html>
  );
}
