import "./globals.css";

export const metadata = { title: "Twiggy Genie", description: "Order food by chatting, over MCP" };

export default function Layout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en">
      <body>{children}</body>
    </html>
  );
}
