import AsyncStorage from "@react-native-async-storage/async-storage";
import React, { useEffect, useState } from "react";
import {
    ActivityIndicator,
    Image,
    Text,
    View,
} from "react-native";
import { API } from "../services/api";

type Props = {
  path: string;
};

export default function PrivateFileImage({ path }: Props) {
  const [imageUri, setImageUri] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let active = true;

    const loadImage = async () => {
      try {
        const token = await AsyncStorage.getItem("token");

        const response = await API.get("/private-file-base64", {
          params: { path },
          headers: {
            Authorization: `Bearer ${token}`,
          },
        });

        const mime = response.data.mime || "image/jpeg";

        if (!mime.startsWith("image/")) {
          throw new Error("File is not an image");
        }

        if (active) {
          setImageUri(`data:${mime};base64,${response.data.base64}`);
        }
      } catch (error) {
        console.log("Old age proof loading error:", error);
      } finally {
        if (active) setLoading(false);
      }
    };

    if (path) loadImage();

    return () => {
      active = false;
    };
  }, [path]);

  if (loading) return <ActivityIndicator />;

  if (!imageUri) return <Text>Image not available</Text>;

  return (
    <View style={{ marginTop: 10 }}>
      <Image
        source={{ uri: imageUri }}
        style={{ width: 220, height: 160 }}
        resizeMode="contain"
      />
    </View>
  );
}