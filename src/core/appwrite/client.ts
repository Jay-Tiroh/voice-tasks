import Constants from "expo-constants";
import { Client } from "react-native-appwrite";

import { APPWRITE_CONFIG } from "@/core/config/appwrite";

const platform =
  Constants.expoConfig?.android?.package ?? APPWRITE_CONFIG.androidPackageName;

export const appwriteClient = new Client()
  .setEndpoint(APPWRITE_CONFIG.endpoint)
  .setProject(APPWRITE_CONFIG.projectId)
  .setPlatform(platform);
