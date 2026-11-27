
import { useState } from "react";

export default function Robot() {
  const [port, setPort] = useState(null);
  const [writer, setWriter] = useState(null);
  const [status, setStatus] = useState("Disconnected");

  async function connectRobot() {
    try {
      const selectedPort = await navigator.serial.requestPort();
      await selectedPort.open({ baudRate: 115200 });

      const serialWriter = selectedPort.writable.getWriter();

      setPort(selectedPort);
      setWriter(serialWriter);
      setStatus("Connected to AQUA");
    } catch (error) {
      setStatus("Connection failed");
      console.error(error);
    }
  }

  async function sendCommand(command) {
    if (!writer) return;

    await writer.write(
      new TextEncoder().encode(command + "\n")
    );
  }

  return (
    <div>
      <h2>AQUA Robot</h2>
      <p>{status}</p>

      <button onClick={connectRobot}>
        Connect Robot
      </button>

      <button onClick={() => sendCommand("HAPPY")}>
        Happy
      </button>

      <button onClick={() => sendCommand("SLEEPY")}>
        Sleepy
      </button>

      <button onClick={() => sendCommand("EXCITED")}>
        Excited
      </button>

      <button onClick={() => sendCommand("NEUTRAL")}>
        Neutral
      </button>
    </div>
  );
}
