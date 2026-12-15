import { useState } from "react";
import { View } from "react-native";
import { useLocalSearchParams, useRouter } from "expo-router";
import { Button } from "~/components/ui/button";
import { Dialog } from "~/components/ui/dialog";
import { Skeleton } from "~/components/ui/skeleton";
import {
  AddressFields,
  useAddressForm,
} from "~/features/customer-account/components/address-fields";
import type { AddressFormValues } from "~/features/customer-account/schemas";
import { notifySuccess } from "~/lib/utils/toast";
import { FormScreen } from "../components/form-screen";
import {
  useDeleteSellerAddress,
  useMakeDefaultSellerAddress,
  useSaveSellerAddress,
  useSellerAddresses,
} from "../hooks";
import type { SellerAddress } from "../types";

// Add / Edit shop address: street, State, City and phone (the seller route has
// no area), saved with POST /seller/addresses. Editing also offers Make default
// and Delete.
export function ShopAddressFormScreen() {
  const router = useRouter();
  const { id } = useLocalSearchParams<{ id?: string }>();
  const addressId = id ? Number(id) : undefined;
  const addresses = useSellerAddresses();
  const existing = addresses.data?.find((a) => a.id === addressId);
  const save = useSaveSellerAddress();
  const makeDefault = useMakeDefaultSellerAddress();
  const remove = useDeleteSellerAddress();
  const [confirmDelete, setConfirmDelete] = useState(false);
  const title = addressId ? "Edit address" : "Add address";

  if (addressId && addresses.isPending) {
    return (
      <FormScreen title={title}>
        <Skeleton className="h-[52px] rounded-card" />
        <Skeleton className="h-[52px] rounded-card" />
        <Skeleton className="h-[52px] rounded-card" />
      </FormScreen>
    );
  }

  const onSave = (values: AddressFormValues) =>
    save.mutate(
      {
        id: addressId,
        address: values.address,
        stateId: values.stateId,
        cityId: values.cityId,
        phone: values.phone,
      },
      {
        onSuccess: () => {
          notifySuccess({
            message: addressId ? "Address updated" : "Address saved",
          });
          router.back();
        },
      },
    );

  return (
    <>
      {/* `key` remounts the form once the saved address has loaded. */}
      <AddressForm
        key={existing?.id ?? "new"}
        title={title}
        existing={existing}
        saving={save.isPending}
        onSave={onSave}
        onMakeDefault={
          existing && !existing.isDefault
            ? () =>
                makeDefault.mutate(existing.id, {
                  onSuccess: () =>
                    notifySuccess({ message: "Default address updated" }),
                })
            : undefined
        }
        makingDefault={makeDefault.isPending}
        onDelete={addressId ? () => setConfirmDelete(true) : undefined}
      />
      <Dialog
        visible={confirmDelete}
        onClose={() => setConfirmDelete(false)}
        icon="trash-outline"
        tone="error"
        title="Delete this address?"
        message="You can add it again later."
        primaryLabel="Delete"
        destructive
        onPrimary={() => {
          setConfirmDelete(false);
          if (addressId) {
            remove.mutate(addressId, {
              onSuccess: () => {
                notifySuccess({ message: "Address deleted" });
                router.back();
              },
            });
          }
        }}
        secondaryLabel="Cancel"
        onSecondary={() => setConfirmDelete(false)}
      />
    </>
  );
}

function AddressForm({
  title,
  existing,
  saving,
  onSave,
  onMakeDefault,
  makingDefault,
  onDelete,
}: {
  title: string;
  existing?: SellerAddress;
  saving: boolean;
  onSave: (values: AddressFormValues) => void;
  onMakeDefault?: () => void;
  makingDefault: boolean;
  onDelete?: () => void;
}) {
  const form = useAddressForm(
    existing
      ? {
          address: existing.address,
          stateId: existing.stateId,
          cityId: existing.cityId,
          areaId: null,
          // The +234 prefix is shown beside the field.
          phone: existing.phone.replace(/^\+?234/, ""),
        }
      : undefined,
  );

  return (
    <FormScreen
      title={title}
      footer={
        <Button
          loading={saving || form.formState.isSubmitting}
          onPress={form.handleSubmit(onSave)}
        >
          {existing ? "Save changes" : "Save address"}
        </Button>
      }
    >
      <AddressFields form={form} showArea={false} />
      {onMakeDefault || onDelete ? (
        <View className="gap-3">
          {onMakeDefault ? (
            <Button
              variant="outline"
              loading={makingDefault}
              onPress={onMakeDefault}
            >
              Make default
            </Button>
          ) : null}
          {onDelete ? (
            <Button
              variant="ghost"
              textClassName="text-[17px] text-destructive-text"
              onPress={onDelete}
            >
              Delete address
            </Button>
          ) : null}
        </View>
      ) : null}
    </FormScreen>
  );
}
