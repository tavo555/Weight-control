import { useRouter } from 'expo-router';

import { CustomFoodForm } from '@/presentation/components/CustomFoodForm';
import { useCustomFoods } from '@/presentation/viewmodels/useCustomFoods';

export default function NewCustomFoodScreen() {
  const router = useRouter();
  const { addCustomFood } = useCustomFoods();

  return (
    <CustomFoodForm
      submitLabel="Guardar alimento"
      onSubmit={async (draft) => {
        await addCustomFood(draft);
        router.back();
      }}
    />
  );
}
