// Placeholder for the center + button. The button opens the "Add food" screen instead of this tab.
import { Redirect } from 'expo-router';

export default function AddTab() {
  return <Redirect href="/log" />;
}
