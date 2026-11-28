// Add an ingredient to the meal being built: search, scan a barcode, or snap a photo.
import { router } from 'expo-router';

import { FoodPicker } from '@/components/FoodPicker';
import { Screen } from '@/components/ui';
import { isAiFood } from '@/services/ai';
import { useData } from '@/store/data';
import { useUI } from '@/store/ui';

export default function AddIngredient() {
  const addToDraft = useUI((s) => s.addToDraft);
  const showToast = useUI((s) => s.showToast);
  const addCustomFood = useData((s) => s.addCustomFood);
  return (
    <Screen>
      <FoodPicker
        mode="ingredient"
        onPick={(f) => { addToDraft([{ fid: f.id, qty: 1 }]); showToast(`Added ${f.name}`); router.back(); }}
        onPickMany={(items) => {
          // AI estimates aren't in the food list yet: save each as a custom food so the meal can use it.
          addToDraft(items.map(({ food, qty }) => {
            if (!isAiFood(food.id)) return { fid: food.id, qty };
            const { id: _id, k: _k, ...rest } = food;
            return { fid: addCustomFood(rest), qty };
          }));
          showToast(`Added ${items.length} item${items.length === 1 ? '' : 's'}`);
          router.back();
        }}
        onCustom={() => router.replace({ pathname: '/custom-food', params: { forMeal: '1' } })}
      />
    </Screen>
  );
}
