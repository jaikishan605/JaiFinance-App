// Placeholder screen — the central FAB navigates to /add and this tab
// is never visually reachable, but expo-router requires a file.
import { Redirect } from "expo-router";
export default function AddPlaceholder() { return <Redirect href="/tabs/dashboard" />; }
