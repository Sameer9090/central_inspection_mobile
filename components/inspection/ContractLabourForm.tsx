import * as DocumentPicker from "expo-document-picker";
import React, { useState } from "react";
import {
  Alert,
  FlatList,
  Image,
  Modal,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View
} from "react-native";
import PrivateFileImage from "../PrivateFileImage";

// ============================================
// REUSABLE COMPONENTS
// ============================================

const SectionTitle = ({ children }: { children: React.ReactNode }) => (
  <Text style={styles.sectionTitle}>{children}</Text>
);

const SubSectionTitle = ({ children }: { children: React.ReactNode }) => (
  <Text style={styles.subSectionTitle}>{children}</Text>
);

const Label = ({
  children,
  required = false,
}: {
  children: React.ReactNode;
  required?: boolean;
}) => (
  <Text style={styles.label}>
    {children}
    {required && <Text style={styles.required}> *</Text>}
  </Text>
);

const ErrorText = ({ children }: { children: React.ReactNode }) => (
  <Text style={styles.errorText}>{children}</Text>
);

const Row = ({ children }: { children: React.ReactNode }) => (
  <View style={styles.row}>{children}</View>
);

const SelectDropdown = ({
  value,
  onSelect,
  options,
  placeholder = "Select",
}: {
  value: string;
  onSelect: (value: string) => void;
  options: string[];
  placeholder?: string;
}) => {
  const [visible, setVisible] = useState(false);

  return (
    <>
      <TouchableOpacity
        style={styles.dropdownButton}
        onPress={() => setVisible(true)}
        activeOpacity={0.7}
      >
        <Text
          style={value ? styles.dropdownText : styles.dropdownPlaceholder}
          numberOfLines={1}
        >
          {value || placeholder}
        </Text>
        <Text style={styles.dropdownArrow}>▼</Text>
      </TouchableOpacity>

      <Modal
        visible={visible}
        transparent
        animationType="fade"
        onRequestClose={() => setVisible(false)}
      >
        <TouchableOpacity
          style={styles.modalOverlay}
          activeOpacity={1}
          onPress={() => setVisible(false)}
        >
          <View style={styles.modalContent}>
            <View style={styles.modalHeader}>
              <Text style={styles.modalTitle}>{placeholder}</Text>
              <TouchableOpacity onPress={() => setVisible(false)}>
                <Text style={styles.modalClose}>✕</Text>
              </TouchableOpacity>
            </View>
            <FlatList
              data={options}
              keyExtractor={(item) => item}
              renderItem={({ item }) => (
                <TouchableOpacity
                  style={[
                    styles.optionItem,
                    value === item && styles.optionItemSelected,
                  ]}
                  onPress={() => {
                    onSelect(item);
                    setVisible(false);
                  }}
                >
                  <Text
                    style={[
                      styles.optionText,
                      value === item && styles.optionTextSelected,
                    ]}
                  >
                    {item}
                  </Text>
                  {value === item && <Text style={styles.checkmark}>✓</Text>}
                </TouchableOpacity>
              )}
              ItemSeparatorComponent={() => (
                <View style={styles.optionSeparator} />
              )}
            />
          </View>
        </TouchableOpacity>
      </Modal>
    </>
  );
};

const NumberInput = ({
  value,
  onChangeText,
  placeholder,
}: {
  value: string;
  onChangeText: (text: string) => void;
  placeholder?: string;
}) => (
  <TextInput
    style={styles.numberInput}
    value={value}
    onChangeText={onChangeText}
    placeholder={placeholder}
    keyboardType="numeric"
    placeholderTextColor="#999"
  />
);

const TextInputField = ({
  value,
  onChangeText,
  placeholder,
  multiline = false,
  numberOfLines = 1,
  maxLength,
}: {
  value: string;
  onChangeText: (text: string) => void;
  placeholder?: string;
  multiline?: boolean;
  numberOfLines?: number;
  maxLength?: number;
}) => (
  <TextInput
    style={[styles.textInput, multiline && styles.textArea]}
    value={value}
    onChangeText={onChangeText}
    placeholder={placeholder}
    placeholderTextColor="#999"
    multiline={multiline}
    numberOfLines={numberOfLines}
    maxLength={maxLength}
  />
);

// ============================================
// CONTRACT LABOUR INSPECTION FORM
// The field names and inspection provisions below follow the supplied Blade form.
export default function ContractLabourForm({
  inspectionContract,
  user,
  onSave,
  onBack,
  currentStep,
  sectionsStatus,
  referenceNumber,
}: {
  inspectionContract: any;
  user: any;
  onSave?: (data: any) => void;
  onBack?: () => void;
  currentStep?: string;
  sectionsStatus?: Record<string, boolean>;
  referenceNumber?: string;
}) {
  const yesNoOptions = ["Yes", "No"];
  const provisionFields = [
    {
      "key": "whether_license_obtained",
      "label": "Whether License obtained while executing contract work through contract labour [Section 47]"
    },
    {
      "key": "whether_contract_labour_numbering",
      "label": "Whether contract labour exceeds maximum number specified in licence [Section 48]"
    },
    {
      "key": "whether_notices_regarding_rates_of_wages",
      "label": "Whether notices regarding rates of wages, hours of work, wage period etc. displayed [Section 31(1)]"
    },
    {
      "key": "whether_copy_of_each_notice_displayed",
      "label": "Whether copy of displayed notices sent to Inspector [Section 31(2)]"
    },
    {
      "key": "electronic_wage_disbursement_and_digital_intimation_contract",
      "label": "Whether electronic wage disbursement is maintained and intimated digitally to the Principal Employer with proof? [Section 55(2)]"
    },
    {
      "key": "whether_intimation_of_commencement",
      "label": "Whether intimation of commencement/completion submitted within 30 days [Section 5(1)]"
    },
    {
      "key": "whether_half_yearly_return",
      "label": "Whether Yearly Return in Form X submitted [Section 33(d)]"
    },
    {
      "key": "whether_contractor_ensured_payment_of_wages",
      "label": "Whether contractor ensured payment of wages within prescribed time [Section 55(1)]"
    },
    {
      "key": "whether_register_of_person_maintained",
      "label": "Whether register of persons employed maintained [Section 33(a)]"
    },
    {
      "key": "whether_wage_register_maintained",
      "label": "Whether wage register maintained [Section 33(a)]"
    },
    {
      "key": "whether_welfare_facilities_regarding_drinking_water",
      "label": "Whether welfare facilities provided (water, latrine, washing) [Section 53]"
    },
    {
      "key": "whether_contractor_creche_facility",
      "label": "Whether creche facility provided [Section 53]"
    },
    {
      "key": "whether_contractor_provides_canteen_facility",
      "label": "Whether canteen facility provided when 100+ contract labour employed [Section 53]"
    },
    {
      "key": "whether_contractor_prvides_rest_rooms",
      "label": "Whether rest rooms provided for night halt [Section 53]"
    },
    {
      "key": "whether_first_aid_provided",
      "label": "Whether first aid facilities provided [Section 53]"
    },
    {
      "key": "issue_of_appointment_letters_contract",
      "label": "Whether Letter of Appointment issued to each worker [Section 6(1)(f)]"
    },
    {
      "key": "whether_contractor_issued_service_certificate",
      "label": "Whether experience certificate issued on termination [Section 56]"
    },
    {
      "key": "whether_wage_slips_formxix_issued",
      "label": "Whether wage slips in Form XIX issued before wage disbursement [Section 33]"
    },
    {
      "key": "safe_workplace_and_machinery_contract",
      "label": "Whether safe workplace and machinery provided? [Section 6 and Section 18]"
    },
    {
      "key": "ppe_provided_contract",
      "label": "Whether PPE provided? [Section 82(d)]"
    },
    {
      "key": "fire_prevention_measures_contract",
      "label": "Whether fire safety and emergency arrangement provided? [Section 80, 84(4)]"
    },
    {
      "key": "safety_instructions_and_training_contract",
      "label": "Whether Safety instructions and training provided? [Section 6(2)(c)]"
    },
    {
      "key": "cleanliness_workplace_contract",
      "label": "Whether proper cleanliness and hygiene is maintained at the workplace? [Section 23(2)(i)]"
    },
    {
      "key": "adequate_lighting_contract",
      "label": "Whether adequate lighting is provided in all work areas? [Section 23(2)(vii)]"
    },
    {
      "key": "proper_ventilation_contract",
      "label": "Whether proper ventilation and suitable temperature are maintained for a healthy working environment? [Section 23(2)(ii)]"
    },
    {
      "key": "issue_of_identity_card_contract",
      "label": "Whether Identity Cards have been issued to all contract workers? [Section 33(a)]"
    },
    {
      "key": "valid_establishment_registration_certificate_contract",
      "label": "Whether the establishment has obtained a valid Establishment Registration Certificate? [Section 3(3)]"
    },
    {
      "key": "contractor_work_order_intimation_to_principal_employer_contract",
      "label": "Whether the Contractor has intimated the Principal Employer upon receiving the Work Order? [Section 50(1)]"
    },
    {
      "key": "electronic_wage_payment_documentary_proof_contract",
      "label": "Whether documentary proof (bank statements/NEFT records) of electronic wage payment is maintained? [Section 55(2)]"
    },
    {
      "key": "leave_and_holiday_registers_maintained_contract",
      "label": "Whether leave and holiday registers are maintained in the prescribed format? [Section 32 and Section 33(a)(v)]"
    },
    {
      "key": "accident_injury_dangerous_occurrence_records_contract",
      "label": "Whether accident, injury, and dangerous occurrence records are properly maintained? [Section 10 and Section 33(a)(v)]"
    },
    {
      "key": "medical_examination_and_health_records_contract",
      "label": "Whether medical examination and health records of workers are maintained, where applicable? [Section 6(1)(c) and Section 85(c)]"
    },
    {
      "key": "is_adolescent_employed_contract",
      "label": "Has any adolescent been employed, and if so, are the specific registers maintained? [Section 32(1)(ii) and Section 33(a)(vi)]"
    },
    {
      "key": "wages_paid_at_applicable_rates_contract",
      "label": "Whether wages paid at applicable rates? [Section 5 under Code on Wages, 2019]"
    },
    {
      "key": "wages_paid_within_prescribed_time_code_wages_contract",
      "label": "Whether wages paid within prescribed time? [Section 17 under Code on Wages, 2019]"
    },
    {
      "key": "unauthorised_wage_deductions_contract",
      "label": "Whether unauthorized/unlawful wage deductions happen? [Section 18 under Code on Wages, 2019]"
    },
    {
      "key": "establishment_registered_and_covered_epfo_esic_contract",
      "label": "Whether the establishment is registered and covered under EPFO and ESIC? [Section 3 read with the First Schedule]"
    },
    {
      "key": "construction_workers_registered_bocw_welfare_board_contract",
      "label": "Whether the construction workers are registered as beneficiaries under the BOCW Welfare Board? [Section 106]"
    }
  ];

  const [answers, setAnswers] = useState<Record<string, string>>(() => {
    const initial: Record<string, string> = {};
    provisionFields.forEach(({ key }) => {
      initial[key] = inspectionContract?.[key] || "";
    });
    return initial;
  });

  const [adolescentDetails, setAdolescentDetails] = useState<any[]>(
    inspectionContract?.adolescent_details_contract?.length
      ? inspectionContract.adolescent_details_contract
      : [{
        labour_office_intimation: "", name: "", address: "", age: "",
        age_proof: null, age_proof_name: "", hazardous_work: "",
        working_hours: "", maintain_register: "", wage_amount: "",
      }]
  );
  const [hasDirections, setHasDirections] = useState(() => {
    const saved = inspectionContract?.has_directions_contract;
    if (saved) return saved;
    const existing = inspectionContract?.contract_directions;
    return Array.isArray(existing) && existing.some((v: string) => !!v.trim()) ? "Yes" : "";
  });
  const [directions, setDirections] = useState<string[]>(
    Array.isArray(inspectionContract?.contract_directions) && inspectionContract.contract_directions.length
      ? inspectionContract.contract_directions
      : [""]
  );
  const [additionalRemarks, setAdditionalRemarks] = useState(
    inspectionContract?.additional_remarks2 || ""
  );
  const [errors, setErrors] = useState<Record<string, string>>({});

  const updateAnswer = (key: string, value: string) => {
    setAnswers((prev) => ({ ...prev, [key]: value }));
    setErrors((prev) => ({ ...prev, [key]: "" }));
  };

  const updateAdolescent = (index: number, field: string, value: any) => {
    setAdolescentDetails((prev) => prev.map((item, i) =>
      i === index ? { ...item, [field]: value } : item
    ));
  };

  const addAdolescent = () => setAdolescentDetails((prev) => [
    ...prev,
    {
      labour_office_intimation: "", name: "", address: "", age: "",
      age_proof: null, age_proof_name: "", hazardous_work: "",
      working_hours: "", maintain_register: "", wage_amount: "",
    },
  ]);

  const removeAdolescent = (index: number) =>
    setAdolescentDetails((prev) => prev.filter((_, i) => i !== index));

  const pickAgeProofDocument = async (index: number) => {
    try {
      const result = await DocumentPicker.getDocumentAsync({
        type: "image/*",
        copyToCacheDirectory: true,
        multiple: false,
      });

      if (result.canceled || !result.assets?.[0]) return;

      const file = result.assets[0];

      if (!file.mimeType?.startsWith("image/")) {
        Alert.alert("Invalid File", "Please select an image only.");
        return;
      }

      updateAdolescent(index, "age_proof", {
        uri: file.uri,
        name: file.name,
        type: file.mimeType || "image/jpeg",
        size: file.size,
      });

      updateAdolescent(index, "age_proof_name", file.name);
    } catch (error) {
      Alert.alert("Error", "Failed to select image.");
    }
  };

  const addDirection = () => setDirections((prev) => [...prev, ""]);
  const removeDirection = (index: number) =>
    setDirections((prev) => prev.filter((_, i) => i !== index));
  const updateDirection = (index: number, value: string) =>
    setDirections((prev) => prev.map((item, i) => i === index ? value : item));

  const validate = () => {
    const nextErrors: Record<string, string> = {};
    provisionFields.forEach(({ key }) => {
      if (!answers[key]) nextErrors[key] = "This field is required";
    });
    if (!hasDirections) nextErrors.has_directions_contract = "This field is required";
    if (hasDirections === "Yes" && !directions.some((item) => item.trim())) {
      nextErrors.contract_directions = "Enter at least one direction";
    }
    if (!additionalRemarks.trim()) nextErrors.additional_remarks2 = "This field is required";
    setErrors(nextErrors);
    return Object.keys(nextErrors).length === 0;
  };

  const handleSave = () => {
    if (!validate()) {
      Alert.alert("Validation Error", "Please fill all required fields");
      return;
    }
    const formData: Record<string, any> = {
      reference_number: referenceNumber || "",
      inspection_type: "contract",
      ...answers,
      adolescent_details_contract: answers.is_adolescent_employed_contract === "Yes"
        ? adolescentDetails
        : [],
      has_directions_contract: hasDirections,
      contract_directions: hasDirections === "Yes" ? directions : [],
      additional_remarks2: additionalRemarks,
    };
    onSave?.(formData);
  };

  return (
    <ScrollView style={styles.scrollView}>
      <View style={styles.container}>
        <Text style={styles.title}>Contract Labour</Text>
        <SectionTitle>
          Inspection Report on The Contract Labour (Under Occupational Safety, Health and Working Conditions Code, 2020)
        </SectionTitle>

        {provisionFields.slice(0, 33).map((field, index) => (
          <View style={styles.formGroup} key={field.key}>
            <Label required>{index + 1}. {field.label}</Label>
            <SelectDropdown
              value={answers[field.key]}
              onSelect={(value) => updateAnswer(field.key, value)}
              options={yesNoOptions}
            />
            {!!errors[field.key] && <ErrorText>{errors[field.key]}</ErrorText>}
          </View>
        ))}

        {answers.is_adolescent_employed_contract === "Yes" && (
          <View style={styles.section}>
            <SectionTitle>Adolescent Worker Details</SectionTitle>
            {adolescentDetails.map((adolescent, index) => (
              <View key={index} style={styles.adolescentBlock}>
                <View style={styles.adolescentHeader}>
                  <Text style={styles.adolescentTitle}>Adolescent Entry #{index + 1}</Text>
                  {index > 0 && (
                    <TouchableOpacity style={styles.removeBtn} onPress={() => removeAdolescent(index)}>
                      <Text style={styles.removeBtnText}>Remove</Text>
                    </TouchableOpacity>
                  )}
                </View>
                <View style={styles.formGroup}>
                  <Label required>a. Whether intimation has been provided to the concerned Labour Office</Label>
                  <SelectDropdown value={adolescent.labour_office_intimation} onSelect={(v) => updateAdolescent(index, "labour_office_intimation", v)} options={yesNoOptions} />
                </View>
                <View style={styles.formGroup}>
                  <Label required>b. Name of the adolescent</Label>
                  <TextInputField value={adolescent.name || ""} onChangeText={(v) => updateAdolescent(index, "name", v)} placeholder="Enter name" maxLength={255} />
                </View>
                <View style={styles.formGroup}>
                  <Label required>c. Address of the adolescent</Label>
                  <TextInputField value={adolescent.address || ""} onChangeText={(v) => updateAdolescent(index, "address", v)} placeholder="Enter address" maxLength={255} />
                </View>
                <View style={styles.formGroup}>
                  <Label required>d. Age of the adolescent</Label>
                  <NumberInput value={String(adolescent.age || "")} onChangeText={(v) => updateAdolescent(index, "age", v)} placeholder="Enter age" />
                </View>
                <View style={styles.formGroup}>
                  <Label required>e. Age proof (Upload document)</Label>

                  <TouchableOpacity
                    style={styles.uploadBtn}
                    onPress={() => pickAgeProofDocument(index)}
                  >
                    <Text style={styles.uploadBtnText}>
                      {adolescent.age_proof_name ||
                        (typeof adolescent.age_proof === "string"
                          ? adolescent.age_proof.split("/").pop()
                          : "Choose File")}
                    </Text>
                  </TouchableOpacity>

                  {/* Existing saved image */}
                  {typeof adolescent.age_proof === "string" &&
                    adolescent.age_proof.length > 0 && (
                      <PrivateFileImage path={adolescent.age_proof} />
                    )}

                  {/* Newly selected image */}
                  {adolescent.age_proof &&
                    typeof adolescent.age_proof === "object" &&
                    adolescent.age_proof.uri && (
                      <Image
                        source={{ uri: adolescent.age_proof.uri }}
                        style={{
                          width: 220,
                          height: 160,
                          marginTop: 10,
                        }}
                        resizeMode="contain"
                      />
                    )}
                </View>
                <View style={styles.formGroup}>
                  <Label required>f. Whether engaged in hazardous occupations</Label>
                  <SelectDropdown value={adolescent.hazardous_work} onSelect={(v) => updateAdolescent(index, "hazardous_work", v)} options={yesNoOptions} />
                </View>
                <View style={styles.formGroup}>
                  <Label required>g. Working hours</Label>
                  <TextInputField value={adolescent.working_hours || ""} onChangeText={(v) => updateAdolescent(index, "working_hours", v)} placeholder="Enter working hours" maxLength={255} />
                </View>
                <View style={styles.formGroup}>
                  <Label required>h. Whether maintains register or not</Label>
                  <SelectDropdown value={adolescent.maintain_register} onSelect={(v) => updateAdolescent(index, "maintain_register", v)} options={yesNoOptions} />
                </View>
                <View style={styles.formGroup}>
                  <Label required>i. Wage paid to the adolescent</Label>
                  <NumberInput value={String(adolescent.wage_amount || "")} onChangeText={(v) => updateAdolescent(index, "wage_amount", v)} placeholder="Enter wage amount" />
                </View>
              </View>
            ))}
            <TouchableOpacity style={styles.addBtn} onPress={addAdolescent}>
              <Text style={styles.addBtnText}>Add Another Adolescent</Text>
            </TouchableOpacity>
          </View>
        )}

        <SectionTitle>Inspection Report on the Contract Labour (under Code on Wages, 2019)</SectionTitle>
        {provisionFields.slice(33, 36).map((field, index) => (
          <View style={styles.formGroup} key={field.key}>
            <Label required>{index + 34}. {field.label}</Label>
            <SelectDropdown value={answers[field.key]} onSelect={(v) => updateAnswer(field.key, v)} options={yesNoOptions} />
            {!!errors[field.key] && <ErrorText>{errors[field.key]}</ErrorText>}
          </View>
        ))}

        <SectionTitle>Inspection Report on the Contract Labour (under Code on Social Security, 2020)</SectionTitle>
        {provisionFields.slice(36).map((field, index) => (
          <View style={styles.formGroup} key={field.key}>
            <Label required>{index + 37}. {field.label}</Label>
            <SelectDropdown value={answers[field.key]} onSelect={(v) => updateAnswer(field.key, v)} options={yesNoOptions} />
            {!!errors[field.key] && <ErrorText>{errors[field.key]}</ErrorText>}
          </View>
        ))}

        <SectionTitle>Directions *</SectionTitle>
        <View style={styles.formGroup}>
          <Label required>Is there any directions to be mentioned?</Label>
          <SelectDropdown
            value={hasDirections}
            onSelect={(value) => {
              setHasDirections(value);
              if (value === "No") setDirections([""]);
            }}
            options={yesNoOptions}
          />
          {!!errors.has_directions_contract && <ErrorText>{errors.has_directions_contract}</ErrorText>}
        </View>
        {hasDirections === "Yes" && (
          <>
            <SubSectionTitle>Directions</SubSectionTitle>
            {directions.map((direction, index) => (
              <View key={index} style={styles.directionRow}>
                <View style={{ flex: 1 }}>
                  <TextInputField value={direction} onChangeText={(v) => updateDirection(index, v)} placeholder="Enter Direction" maxLength={255} />
                </View>
                {index === 0 ? (
                  <TouchableOpacity style={styles.addDirectionBtn} onPress={addDirection}>
                    <Text style={styles.addDirectionBtnText}>Add</Text>
                  </TouchableOpacity>
                ) : (
                  <TouchableOpacity style={styles.removeDirectionBtn} onPress={() => removeDirection(index)}>
                    <Text style={styles.removeDirectionBtnText}>Remove</Text>
                  </TouchableOpacity>
                )}
              </View>
            ))}
            {!!errors.contract_directions && <ErrorText>{errors.contract_directions}</ErrorText>}
          </>
        )}

        <View style={styles.formGroup}>
          <Label required>Additional Remarks</Label>
          <TextInputField value={additionalRemarks} onChangeText={setAdditionalRemarks} placeholder="Enter Remarks" multiline numberOfLines={3} maxLength={255} />
          {!!errors.additional_remarks2 && <ErrorText>{errors.additional_remarks2}</ErrorText>}
        </View>

        <View style={styles.buttonRow}>
          <TouchableOpacity style={styles.saveButton} onPress={handleSave}>
            <Text style={styles.saveButtonText}>Save & Continue</Text>
          </TouchableOpacity>
          <TouchableOpacity style={styles.backButton} onPress={onBack}>
            <Text style={styles.backButtonText}>← Back</Text>
          </TouchableOpacity>
        </View>
      </View>
    </ScrollView>
  );
}


const styles = StyleSheet.create({
  scrollView: {
    flex: 1,
    backgroundColor: "#f5f5f5",
  },
  container: {
    backgroundColor: "#fff",
    padding: 15,
    borderRadius: 10,
    margin: 10,
    marginTop: 15,
  },
  title: {
    fontSize: 22,
    fontWeight: "bold",
    marginBottom: 20,
    color: "#333",
  },
  sectionTitle: {
    fontSize: 18,
    fontWeight: "600",
    marginBottom: 15,
    marginTop: 20,
    color: "#333",
    borderBottomWidth: 1,
    borderBottomColor: "#e0e0e0",
    paddingBottom: 8,
  },
  subSectionTitle: {
    fontSize: 16,
    fontWeight: "600",
    marginBottom: 12,
    marginTop: 10,
    color: "#444",
  },
  section: {
    marginTop: 10,
  },
  row: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    marginBottom: 15,
    paddingVertical: 8,
    borderBottomWidth: 1,
    borderBottomColor: "#f0f0f0",
  },
  label: {
    flex: 1,
    marginRight: 10,
    fontSize: 14,
    color: "#333",
    lineHeight: 20,
  },
  required: {
    color: "#e53935",
    fontWeight: "bold",
  },
  formGroup: {
    marginBottom: 16,
  },
  errorText: {
    color: "#e53935",
    fontSize: 12,
    marginTop: 4,
  },
  textInput: {
    borderWidth: 1,
    borderColor: "#ddd",
    borderRadius: 6,
    paddingHorizontal: 12,
    paddingVertical: 10,
    fontSize: 14,
    color: "#333",
    backgroundColor: "#fafafa",
  },
  textArea: {
    height: 80,
    textAlignVertical: "top",
  },
  numberInput: {
    borderWidth: 1,
    borderColor: "#ddd",
    borderRadius: 6,
    paddingHorizontal: 8,
    paddingVertical: 8,
    fontSize: 14,
    color: "#333",
    backgroundColor: "#fafafa",
    width: 80,
    textAlign: "center",
  },
  dropdownButton: {
    marginTop: 6,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    borderWidth: 1,
    borderColor: "#ddd",
    borderRadius: 8,
    backgroundColor: "#fafafa",
    paddingHorizontal: 14,
    paddingVertical: 12,
    minHeight: 48,
  },
  dropdownText: {
    fontSize: 15,
    color: "#333",
    flex: 1,
    marginRight: 8,
  },
  dropdownPlaceholder: {
    fontSize: 15,
    color: "#999",
    flex: 1,
    marginRight: 8,
  },
  dropdownArrow: {
    fontSize: 12,
    color: "#1976D2",
    fontWeight: "bold",
  },
  modalOverlay: {
    flex: 1,
    backgroundColor: "rgba(0,0,0,0.4)",
    justifyContent: "center",
    alignItems: "center",
    padding: 20,
  },
  modalContent: {
    backgroundColor: "#fff",
    borderRadius: 12,
    width: "100%",
    maxHeight: "70%",
    overflow: "hidden",
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.15,
    shadowRadius: 12,
    elevation: 8,
  },
  modalHeader: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    paddingHorizontal: 18,
    paddingVertical: 14,
    borderBottomWidth: 1,
    borderBottomColor: "#eee",
  },
  modalTitle: {
    fontSize: 16,
    fontWeight: "600",
    color: "#333",
  },
  modalClose: {
    fontSize: 18,
    color: "#999",
    fontWeight: "600",
    padding: 4,
  },
  optionItem: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    paddingHorizontal: 18,
    paddingVertical: 14,
  },
  optionItemSelected: {
    backgroundColor: "#E3F2FD",
  },
  optionText: {
    fontSize: 15,
    color: "#333",
  },
  optionTextSelected: {
    color: "#1976D2",
    fontWeight: "600",
  },
  checkmark: {
    fontSize: 16,
    color: "#1976D2",
    fontWeight: "bold",
  },
  optionSeparator: {
    height: 1,
    backgroundColor: "#f0f0f0",
    marginLeft: 18,
  },
  adolescentBlock: {
    borderWidth: 1,
    borderColor: "#ddd",
    borderRadius: 8,
    padding: 12,
    marginBottom: 12,
    backgroundColor: "#fafafa",
  },
  adolescentHeader: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    marginBottom: 12,
  },
  adolescentTitle: {
    fontSize: 15,
    fontWeight: "600",
    color: "#333",
  },
  removeBtn: {
    backgroundColor: "#e53935",
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 4,
  },
  removeBtnText: {
    color: "#fff",
    fontSize: 12,
    fontWeight: "600",
  },
  addBtn: {
    backgroundColor: "#1976D2",
    paddingVertical: 12,
    borderRadius: 6,
    alignItems: "center",
    marginTop: 8,
  },
  addBtnText: {
    color: "#fff",
    fontSize: 14,
    fontWeight: "600",
  },
  uploadBtn: {
    borderWidth: 1,
    borderColor: "#1976D2",
    borderRadius: 6,
    paddingVertical: 10,
    paddingHorizontal: 16,
    alignSelf: "flex-start",
    marginTop: 6,
  },
  uploadBtnText: {
    color: "#1976D2",
    fontSize: 14,
    fontWeight: "500",
  },
  directionRow: {
    flexDirection: "row",
    alignItems: "center",
    marginBottom: 10,
    gap: 8,
  },
  addDirectionBtn: {
    backgroundColor: "#1976D2",
    paddingHorizontal: 16,
    paddingVertical: 10,
    borderRadius: 6,
    justifyContent: "center",
  },
  addDirectionBtnText: {
    color: "#fff",
    fontSize: 13,
    fontWeight: "600",
  },
  removeDirectionBtn: {
    backgroundColor: "#e53935",
    paddingHorizontal: 12,
    paddingVertical: 10,
    borderRadius: 6,
    justifyContent: "center",
  },
  removeDirectionBtnText: {
    color: "#fff",
    fontSize: 13,
    fontWeight: "600",
  },
  buttonRow: {
    flexDirection: "row",
    justifyContent: "flex-end",
    alignItems: "center",
    marginTop: 24,
    gap: 12,
  },
  saveButton: {
    backgroundColor: "#1976D2",
    paddingVertical: 14,
    paddingHorizontal: 24,
    borderRadius: 8,
  },
  saveButtonText: {
    color: "#fff",
    textAlign: "center",
    fontWeight: "bold",
    fontSize: 15,
  },
  backButton: {
    backgroundColor: "#757575",
    paddingVertical: 14,
    paddingHorizontal: 20,
    borderRadius: 8,
  },
  backButtonText: {
    color: "#fff",
    textAlign: "center",
    fontWeight: "600",
    fontSize: 15,
  },
});