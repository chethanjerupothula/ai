import { useState, useEffect, useCallback } from "react";
import { supabase } from "@/integrations/supabase/client";

const DEVICE_ID_KEY = "roi_device_id";

function getOrCreateDeviceId(): string {
  let id = localStorage.getItem(DEVICE_ID_KEY);
  if (!id) {
    id = crypto.randomUUID();
    localStorage.setItem(DEVICE_ID_KEY, id);
  }
  return id;
}

export interface DevicePreferences {
  deviceId: string;
  language: string;
}

export function useDevicePreferences() {
  const [preferences, setPreferences] = useState<DevicePreferences | null>(null);
  const [isFirstVisit, setIsFirstVisit] = useState(false);
  const [loading, setLoading] = useState(true);
  const deviceId = getOrCreateDeviceId();

  useEffect(() => {
    async function load() {
      try {
        const { data, error } = await supabase
          .from("device_preferences")
          .select("*")
          .eq("device_id", deviceId)
          .maybeSingle();

        if (error) {
          console.error("Failed to load device preferences:", error);
          setIsFirstVisit(true);
          setLoading(false);
          return;
        }

        if (data) {
          setPreferences({ deviceId: data.device_id, language: data.language });
          setIsFirstVisit(false);
        } else {
          setIsFirstVisit(true);
        }
      } catch (err) {
        console.error("Device preferences error:", err);
        setIsFirstVisit(true);
      }
      setLoading(false);
    }
    load();
  }, [deviceId]);

  const saveLanguage = useCallback(
    async (language: string) => {
      const { data: existing } = await supabase
        .from("device_preferences")
        .select("id")
        .eq("device_id", deviceId)
        .maybeSingle();

      if (existing) {
        await supabase
          .from("device_preferences")
          .update({ language, updated_at: new Date().toISOString() })
          .eq("device_id", deviceId);
      } else {
        await supabase
          .from("device_preferences")
          .insert({ device_id: deviceId, language });
      }

      setPreferences({ deviceId, language });
      setIsFirstVisit(false);
    },
    [deviceId]
  );

  return { preferences, isFirstVisit, loading, saveLanguage };
}
