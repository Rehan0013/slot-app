import React, { useState } from "react";
import { StyleSheet } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import {
  type RouteProp,
  useNavigation,
  useRoute,
} from "@react-navigation/native";
import type { NativeStackNavigationProp } from "@react-navigation/native-stack";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { api } from "@/api/endpoints";
import { AtmosphericBackground } from "@/components/atmospheric-background";
import { DashboardSkeleton } from "@/components/skeleton";
import { SlotForm, type SlotFormSubmitData } from "@/components/slot-form";
import { ErrorState } from "@/components/state-views";
import type { RootStackParamList } from "@/navigation/types";
import { Spacing } from "@/theme/tokens";
import { haptics } from "@/utils/haptics";

export function EditSlotScreen() {
  const route = useRoute<RouteProp<RootStackParamList, "EditSlot">>();
  const { id } = route.params;
  const navigation = useNavigation<NativeStackNavigationProp<RootStackParamList>>();
  const queryClient = useQueryClient();
  const [serverError, setServerError] = useState<string | null>(null);

  const slotQuery = useQuery({
    queryKey: ["slot", id],
    queryFn: () => api.getSlot(id),
    enabled: Boolean(id),
  });

  const updateMutation = useMutation({
    mutationFn: (payload: SlotFormSubmitData) => api.updateSlot(id, payload),
    onSuccess: () => {
      haptics.success();
      void queryClient.invalidateQueries({ queryKey: ["slot", id] });
      void queryClient.invalidateQueries({ queryKey: ["analytics"] });
      void queryClient.invalidateQueries({ queryKey: ["slots-paginated"] });
      navigation.goBack();
    },
    onError: (err) => {
      setServerError(err.message);
      haptics.error();
    },
  });

  if (slotQuery.isLoading && !slotQuery.data) {
    return (
      <AtmosphericBackground>
        <SafeAreaView style={styles.pad}>
          <DashboardSkeleton />
        </SafeAreaView>
      </AtmosphericBackground>
    );
  }

  if (slotQuery.error || !slotQuery.data) {
    return (
      <AtmosphericBackground>
        <SafeAreaView style={styles.pad}>
          <ErrorState
            message={slotQuery.error?.message || "Slot not found."}
            onRetry={() => {
              void slotQuery.refetch();
            }}
          />
        </SafeAreaView>
      </AtmosphericBackground>
    );
  }

  const slot = slotQuery.data.slot;

  return (
    <SlotForm
      isEditing
      initialData={{
        id: slot.id,
        type: slot.type,
        quantity: slot.quantity,
        investorName: slot.investorName,
        mobileNo: slot.mobileNo,
        investmentDate: slot.investmentDate,
        returnDate: slot.returnDate,
        amount: slot.amount,
        returnAmount: slot.returnAmount,
        status: slot.status,
      }}
      isPending={updateMutation.isPending}
      serverError={serverError}
      onSubmit={async (payload) => {
        setServerError(null);
        await updateMutation.mutateAsync(payload);
      }}
    />
  );
}

const styles = StyleSheet.create({
  pad: { flex: 1, padding: Spacing.lg },
});
