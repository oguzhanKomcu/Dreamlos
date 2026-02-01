import React, { useMemo, useState, useCallback } from "react";
import { Modal, Platform, Pressable, StyleSheet, Text, TextInput, View, FlatList, TouchableOpacity } from "react-native";
import type { CountryDialCode } from "@/constants/countries";
import { COUNTRIES } from "@/constants/countries";

interface PhoneInputProps {
  country: CountryDialCode;
  onSelectCountry: (c: CountryDialCode) => void;
  value: string;
  onChangeText: (t: string) => void;
  placeholder?: string;
  testID?: string;
}

export default function PhoneInput({ country, onSelectCountry, value, onChangeText, placeholder, testID }: PhoneInputProps) {
  const [open, setOpen] = useState<boolean>(false);
  const [search, setSearch] = useState<string>("");

  const filtered = useMemo(() => {
    const s = search.toLowerCase();
    return COUNTRIES.filter(c => c.name.toLowerCase().includes(s) || c.dialCode.includes(s) || c.code.toLowerCase().includes(s));
  }, [search]);

  const select = useCallback((c: CountryDialCode) => {
    onSelectCountry(c);
    setOpen(false);
  }, [onSelectCountry]);

  return (
    <View style={styles.wrapper}>
      <Pressable style={styles.country} onPress={() => setOpen(true)} testID={(testID ?? "") + "-country-button"}>
        <Text style={styles.flag}>{country.flag}</Text>
        <Text style={styles.code}>{country.dialCode}</Text>
      </Pressable>
      <TextInput
        style={styles.input}
        keyboardType="phone-pad"
        placeholder={placeholder ?? "Telefon numarası"}
        placeholderTextColor="#666"
        value={value}
        onChangeText={onChangeText}
        testID={(testID ?? "") + "-number-input"}
      />

      <Modal
        visible={open}
        transparent
        animationType={Platform.OS === "web" ? "none" : "slide"}
        onRequestClose={() => setOpen(false)}
      >
        <View style={styles.modalBackdrop}>
          <View style={styles.modalCard}>
            <Text style={styles.modalTitle}>Ülke Seçimi</Text>
            <TextInput
              style={styles.search}
              placeholder="Ara"
              placeholderTextColor="#777"
              value={search}
              onChangeText={setSearch}
              autoCapitalize="none"
              testID={(testID ?? "") + "-country-search"}
            />
            <FlatList
              data={filtered}
              keyExtractor={(item) => item.code}
              renderItem={({ item }) => (
                <TouchableOpacity style={styles.countryRow} onPress={() => select(item)} testID={(testID ?? "") + "-country-" + item.code}>
                  <Text style={styles.flag}>{item.flag}</Text>
                  <Text style={styles.countryName}>{item.name}</Text>
                  <Text style={styles.countryDial}>{item.dialCode}</Text>
                </TouchableOpacity>
              )}
              keyboardShouldPersistTaps="handled"
            />
            <TouchableOpacity style={styles.closeBtn} onPress={() => setOpen(false)} testID={(testID ?? "") + "-country-close"}>
              <Text style={styles.closeText}>Kapat</Text>
            </TouchableOpacity>
          </View>
        </View>
      </Modal>
    </View>
  );
}

const styles = StyleSheet.create({
  wrapper: {
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: "rgba(255, 255, 255, 0.1)",
    borderRadius: 12,
    paddingHorizontal: 10,
    height: 56,
  },
  country: {
    flexDirection: "row",
    alignItems: "center",
    paddingHorizontal: 8,
    paddingVertical: 6,
    borderRadius: 10,
    backgroundColor: "rgba(255,255,255,0.08)",
    marginRight: 8,
  },
  flag: {
    fontSize: 18,
    marginRight: 6,
  },
  code: {
    color: "#f5f5f5",
    fontSize: 14,
    fontWeight: "600",
  },
  input: {
    flex: 1,
    color: "#f5f5f5",
    fontSize: 16,
  },
  modalBackdrop: {
    flex: 1,
    backgroundColor: "rgba(0,0,0,0.5)",
    justifyContent: "center",
    padding: 20,
  },
  modalCard: {
    backgroundColor: "#1a1a2e",
    borderRadius: 12,
    maxHeight: "80%",
    padding: 16,
  },
  modalTitle: {
    color: "#f5f5f5",
    fontSize: 18,
    fontWeight: "700",
    marginBottom: 10,
  },
  search: {
    backgroundColor: "rgba(255,255,255,0.08)",
    borderRadius: 10,
    paddingHorizontal: 12,
    height: 44,
    color: "#f5f5f5",
    marginBottom: 10,
  },
  countryRow: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    paddingVertical: 10,
    borderBottomWidth: StyleSheet.hairlineWidth,
    borderBottomColor: "rgba(255,255,255,0.08)",
  },
  countryName: {
    flex: 1,
    color: "#f5f5f5",
    marginLeft: 8,
    fontSize: 14,
  },
  countryDial: {
    color: "#a8a8a8",
    fontSize: 12,
  },
  closeBtn: {
    alignSelf: "center",
    marginTop: 10,
    paddingHorizontal: 16,
    paddingVertical: 10,
    borderRadius: 10,
    backgroundColor: "#e94560",
  },
  closeText: {
    color: "#fff",
    fontSize: 14,
    fontWeight: "600",
  },
});