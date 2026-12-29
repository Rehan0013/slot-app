import React, { useState } from "react";
import { useNavigation } from "@react-navigation/native";
import type { NativeStackNavigationProp } from "@react-navigation/native-stack";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { api } from "@/api/endpoints";
import { SlotForm, type SlotFormSubmitData } from "@/components/slot-form";
import type { RootStackParamList } from "@/navigation/types";
import { haptics } from "@/utils/haptics";

export function NewSlotScreen() {
  const navigation = useNavigation<NativeStackNavigationProp<RootStackParamList>>();
  const queryClient = useQueryClient();
  const [serverError, setServerError] = useState<string | null>(null);

  const createMutation = useMutation({
    mutationFn: (payload: SlotFormSubmitData) =>
      api.createSlot({
        type: payload.type,
        quantity: payload.quantity,
        investorName: payload.investorName,
        mobileNo: payload.mobileNo,
        investmentDate: payload.investmentDate,
        returnDate: payload.returnDate,
        amount: payload.amount,
        returnAmount: payload.returnAmount,
      }),
    onSuccess: (created) => {
      haptics.success();
      void queryClient.invalidateQueries({ queryKey: ["analytics"] });
      void queryClient.invalidateQueries({ queryKey: ["slots-paginated"] });
      navigation.replace("SlotDetails", { id: created.id });
    },
    onError: (err) => {
      setServerError(err.message);
      haptics.error();
    },
  });

  return (
    <SlotForm
      isEditing={false}
      isPending={createMutation.isPending}
      serverError={serverError}
      onSubmit={async (payload) => {
        setServerError(null);
        await createMutation.mutateAsync(payload);
      }}
    />
  );
}
