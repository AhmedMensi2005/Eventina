"use client";
import CreateEvent from "@/features/events/CreateEvent";

export default function CreateEventPage() {
  return <CreateEvent />;
}
import { useEffect, useState } from "react";

export default function Home() {
  const [message, setMessage] = useState("Loading...");
  const [error, setError] = useState("");

  useEffect(() => {
    fetch("http://localhost:8080/api/hello")
      .then((response) => {
        if (!response.ok) {
          throw new Error("Backend request failed");
        }
        return response.json();
      })
      .then((data) => setMessage(data.message))
      .catch(() => setError("Cannot connect to Spring Boot"));
  }, []);

  return (
    <main className="flex min-h-screen flex-col items-center justify-center p-8">
      <h1 className="text-4xl font-bold">
        Full Stack Application
      </h1>

      <p className="mt-6 text-xl">
        {error || message}
      </p>
    </main>
  );
}