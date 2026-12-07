import { useState } from "react";
import { View } from "react-native";
import { router } from "expo-router";
import { DemoFill } from "~/components/demo-fill";
import { Screen } from "~/components/screen";
import { SetupFooter } from "~/features/customer-onboarding/components/setup-footer";
import { Button } from "~/components/ui/button";
import { Card } from "~/components/ui/card";
import { UploadTile } from "~/components/ui/upload-tile";
import { MediaPickerSheet } from "~/components/ui/media-picker-sheet";
import { Text } from "~/components/ui/text";
import { SetupHeader } from "~/features/customer-onboarding/components/setup-header";
import type { DocumentKey } from "~/features/rider-account/types";
import { afterSheetCloses, pickForRider } from "../pick";
import { useRiderApplication } from "../store";

const DOCS: {
  key: DocumentKey;
  title: string;
  hint: string;
  motorbikeOnly?: boolean;
}[] = [
  {
    key: "government_id",
    title: "Government ID",
    hint: "Clear photo of the front, JPG or PNG",
  },
  {
    key: "drivers_licence",
    title: "Driver's licence",
    hint: "Needed for motorbike riders",
    motorbikeOnly: true,
  },
  {
    key: "id_photo",
    title: "Photo of you holding your ID",
    hint: "Helps us confirm it is you",
  },
];

// Rider 3 · Documents: three upload rows, each a card with a small upload tile
// (dashed until a file is picked, then the picture with a green check). The licence is only required
// for motorbike riders.
export function RiderDocumentsStepScreen() {
  const app = useRiderApplication();
  const [picking, setPicking] = useState<DocumentKey | null>(null);
  const docs = DOCS.filter(
    (d) => !d.motorbikeOnly || app.vehicle === "motorbike",
  );
  const complete = docs.every((d) => app.documents[d.key]);

  const pick = (source: "camera" | "library" | "file") => {
    const key = picking;
    if (!key) return;
    afterSheetCloses(async () => {
      const file = await pickForRider(source, key);
      if (file) app.setDocument(key, file);
    });
  };

  const fill = () => {
    // eslint-disable-next-line @typescript-eslint/no-require-imports
    const demo = require("~/demo/customer") as typeof import("~/demo/customer");
    for (const doc of docs) {
      const file = demo.pickDemoDocument(doc.key);
      app.setDocument(doc.key, { uri: file.uri, name: file.name });
    }
  };

  return (
    <View className="flex-1">
      <Screen contentContainerStyle={{ gap: 14 }}>
        <SetupHeader step={3} total={4} label="Documents" />
        <View className="gap-1.5">
          <Text
            accessibilityRole="header"
            className="font-sans-bold text-[26px] leading-8 tracking-[-0.3px]"
          >
            Upload your documents
          </Text>
          <Text tone="muted" className="font-sans-medium text-base leading-6">
            We check these before you can take deliveries.
          </Text>
        </View>
        <DemoFill
          label="Fill all documents"
          onFill={
            process.env.EXPO_PUBLIC_DEMO_MODE === "true" ? fill : undefined
          }
        />
        <View className="gap-3">
          {docs.map((doc) => {
            const file = app.documents[doc.key];
            return (
              <Card key={doc.key} className="flex-row items-center gap-3 p-3">
                <UploadTile
                  state={file ? "done" : "empty"}
                  uri={file?.uri}
                  className="h-20 w-24"
                  onPress={() => setPicking(doc.key)}
                />
                <View className="min-w-0 flex-1 gap-1">
                  <Text className="font-sans-bold text-[15px]">
                    {doc.title}
                  </Text>
                  <Text variant="caption" numberOfLines={2}>
                    {file ? file.name : doc.hint}
                  </Text>
                </View>
              </Card>
            );
          })}
        </View>
      </Screen>
      <SetupFooter>
        <Button
          disabled={!complete}
          onPress={() => router.push("/rider-setup/payout")}
        >
          Continue
        </Button>
      </SetupFooter>

      <MediaPickerSheet
        visible={picking !== null}
        onClose={() => setPicking(null)}
        title="Upload a document"
        onTakePhoto={() => pick("camera")}
        onChooseLibrary={() => pick("library")}
        onChooseFile={() => pick("file")}
      />
    </View>
  );
}
