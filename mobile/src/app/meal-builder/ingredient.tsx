// Add an ingredient to the meal being built: search, scan a barcode, or snap a photo.
import { router } from 'expo-router';

import { FoodPicker } from '@/components/FoodPicker';
import { Screen } from '@/components/ui';
import { useUI } from '@/store/ui';

export default function AddIngredient() {
  const addToDraft = useUI((s) => s.addToDraft);
  const showToast = useUI((s) => s.showToast);
  return (
    <Screen>
      <FoodPicker
        mode="ingredient"
        onPick={(f) => { addToDraft([{ fid: f.id, qty: 1 }]); showToast(`Added ${f.name}`); router.back(); }}
        onPickMany={(items) => { addToDraft(items); showToast(`Added ${items.length} item${items.length === 1 ? '' : 's'}`); router.back(); }}
        onCustom={() => router.replace({ pathname: '/custom-food', params: { forMeal: '1' } })}
      />
    </Screen>
  );
}
