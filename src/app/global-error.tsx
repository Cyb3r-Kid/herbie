"use client";
export default function GlobalError({ reset }: { reset: () => void }) {
  return (
    <html lang="en">
      <body
        style={{
          fontFamily: "Georgia,serif",
          background: "#f8f8f0",
          color: "#183010",
          padding: 50,
        }}
      >
        <h1>Our garden needs a little moment.</h1>
        <p>The store could not connect. Please try again shortly.</p>
        <button onClick={reset}>Try again</button>
      </body>
    </html>
  );
}
