// The camera request can finish after React unmounts. Dispose again after start
// settles so a late permission grant can never leave the camera running.
export function startScannerSession(scanner: { start(): Promise<void>; destroy(): void }, onError: (error: unknown) => void) {
  let disposed = false;
  void scanner.start().then(() => {
    if (disposed) scanner.destroy();
  }).catch((error: unknown) => {
    scanner.destroy();
    if (!disposed) onError(error);
  });
  return () => { disposed = true; scanner.destroy(); };
}

export function cameraErrorMessage(error: unknown) {
  const name = error instanceof Error ? error.name : "";
  if (name === "NotAllowedError" || /permission|denied/i.test(String(error)))
    return "Camera permission was denied. Allow camera access in your browser settings or enter the code manually.";
  if (name === "NotFoundError" || /not found|no camera/i.test(String(error)))
    return "No camera is available. Enter the ticket code manually.";
  if (name === "NotReadableError") return "The camera is busy. Close other camera apps and try again, or enter the code manually.";
  return "Unable to start the camera. Use HTTPS or localhost, check camera permissions, or enter the code manually.";
}
