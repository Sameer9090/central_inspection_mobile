
import DateTimePicker from "@react-native-community/datetimepicker";
import * as DocumentPicker from "expo-document-picker";
import React, { useState } from "react";
import {
  Alert,
  Image,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from "react-native";
import PrivateFileImage from "../PrivateFileImage";

type Props = {
  inspectionCombined?: Record<string, any>;
  user?: any;
  onSave?: (data: any) => void;
  onBack?: () => void;
  currentStep?: string;
  sectionsStatus?: Record<string, boolean>;
  referenceNumber?: string;
  eodbCommon?: any;
  eodbAse?: any;
  common?: any;
  inspectionRecord?: any;
};

const CHECKLIST = [
  {
    title: "A. Records and Registers",
    items: [
      ["appointment_letters_issued", "Appointment letters issued to workers"],
      ["attendance_register_maintained", "Muster roll / attendance register maintained"],
      ["wage_overtime_register_maintained", "Wage register and overtime records maintained"],
      ["leave_weeklyoff_records_maintained", "Leave and weekly-off records maintained"],
      ["accident_register_maintained", "Accident and dangerous occurrence register maintained"],
      ["medical_records_maintained", "Medical examination records maintained"],
      ["contractor_records_maintained", "Records of contractors and contract workers maintained"],
      ["fines_deductions_register_maintained", "Register of fines, deductions for damage and loss maintained"],
    ],
  },
  {
    title: "B. Safety and Health",
    items: [
      ["fire_extinguishers_available", "Fire extinguishers available, within validity date and accessible"],
      ["fire_exits_alarm_working", "Fire exits unobstructed and marked, alarm system working"],
      ["mock_drills_conducted", "Mock drills conducted and recorded"],
      ["machinery_guards_in_place", "Machinery adequately guarded, safety guards in place"],
      ["lifting_machines_tested", "Lifting machines / pressure vessels tested and certified"],
      ["electrical_installations_safe", "Electrical installations safe, earthing and cabling in order"],
      ["ventilation_lighting_adequate", "Adequate ventilation, lighting and temperature control"],
      ["hazardous_process_controls", "Hazardous process controls in place; safety data available"],
      ["ppe_provided_and_used", "PPE provided, in good condition and used"],
      ["safety_committee_constituted", "Safety committee constituted (if required)"],
      ["safety_officer_appointed", "Safety officer appointed (if required)"],
      ["emergency_plan_displayed", "Emergency plan displayed and workers aware"],
      ["first_aid_facility_available", "First-aid box stocked, trained first-aider available"],
    ],
  },
  {
    title: "C. Welfare Facilities",
    items: [
      ["safe_drinking_water_available", "Safe drinking water facilities available"],
      ["toilet_facilities_available", "Sufficient toilets, separate for women, clean"],
      ["washing_bathing_facilities", "Washing and bathing facilities available"],
      ["canteen_available", "Canteen available (if applicable)"],
      ["creche_available", "Creche available (if applicable)"],
      ["rest_room_available", "Rest room / shelter available"],
      ["migrant_accommodation_adequate", "Accommodation for migrant workers adequate (if applicable)"],
    ],
  },
  {
    title: "D. Working Conditions",
    items: [
      ["working_hours_within_limits", "Daily and weekly working hours within prescribed limits"],
      ["rest_intervals_observed", "Rest intervals and spread-over observed"],
      ["overtime_within_limits", "Overtime within prescribed limits and paid at prescribed rates"],
      ["weekly_rest_and_leave_given", "Weekly rest and leave provided(If not compensatory leave given or not)"],
      ["annual_health_checkup_conducted", "Annual health check-up conducted (where required) "],
      ["women_night_work_safety_ensured", "Women's night work: consent, safety and transport ensured"],
      ["wages_paid_on_time", "Wages paid on time to direct and contract workers"],
      ["principal_employer_responsibility_discharged", "Principal employer responsibility for contract labour discharged"],
    ],
  },
] as const;

export default function CombinedForm({
  inspectionCombined = {},
  user,
  onSave,
  onBack,
  referenceNumber,
  eodbCommon,
  eodbAse,
  common,
  inspectionRecord,
}: Props) {
  const [form, setForm] = useState<Record<string, any>>({
    ...inspectionCombined,
  });

  const [directions, setDirections] = useState<string[]>(
    Array.isArray(inspectionCombined.combined_directions) &&
      inspectionCombined.combined_directions.length
      ? inspectionCombined.combined_directions.map((x: any) =>
        typeof x === "string" ? x : x?.direction || ""
      )
      : [""]
  );

  const initialDirectionsChoice =
    inspectionCombined.has_combined_directions ??
    inspectionCombined.combined_has_directions ??
    "";

  const [hasDirections, setHasDirections] = useState<string>(
    initialDirectionsChoice === "Yes" ||
      initialDirectionsChoice === "No"
      ? initialDirectionsChoice
      : Array.isArray(inspectionCombined.combined_directions) &&
        inspectionCombined.combined_directions.some((x: any) =>
          (typeof x === "string" ? x : x?.direction || "").trim()
        )
        ? "Yes"
        : ""
  );

  const [photo, setPhoto] = useState<any>(null);

  const [errors, setErrors] = useState<Record<string, string>>({});
  const [showDatePicker, setShowDatePicker] = useState<
    "combined_compliance_deadline" |
    "combined_followup_date" |
    null
  >(null);
  // Update field and clear its validation error
  const set = (key: string, value: any) => {
    setForm((prev) => ({ ...prev, [key]: value }));

    setErrors((prev) => {
      const updated = { ...prev };
      delete updated[key];
      return updated;
    });
  };

  // Update direction text and clear direction error
  const updateDirection = (index: number, value: string) => {
    setDirections((prev) =>
      prev.map((item, i) => (i === index ? value : item))
    );

    if (value.trim()) {
      setErrors((prev) => {
        const updated = { ...prev };
        delete updated.combined_directions;
        return updated;
      });
    }
  };

  // Update Yes/No direction selection
  const updateHasDirections = (value: string) => {
    setHasDirections(value);

    // Match the website: selecting No clears directions and compliance dates.
    if (value === "No") {
      setDirections([""]);
      setForm((prev) => ({
        ...prev,
        combined_compliance_deadline: "",
        combined_followup_date: "",
      }));
      setShowDatePicker(null);
    }

    setErrors((prev) => {
      const updated = { ...prev };
      delete updated.has_combined_directions;
      delete updated.combined_has_directions; // clear legacy validation key too
      delete updated.combined_directions;
      delete updated.combined_compliance_deadline;
      delete updated.combined_followup_date;
      return updated;
    });
  };

  // Reusable input with mandatory asterisk and inline error
  const input = (
    label: string,
    key: string,
    keyboardType: any = "default",
    multiline = false,
    required = false
  ) => {
    const isDate = keyboardType === "date";

    return (
      <View style={s.field} key={key}>
        {required ? (
          <RequiredLabel>{label}</RequiredLabel>
        ) : (
          <Text style={s.label}>{label}</Text>
        )}

        {isDate ? (
          <>
            <TouchableOpacity
              style={[
                s.input,
                { justifyContent: "center" },
                errors[key] && s.inputError,
              ]}
              onPress={() => setShowDatePicker(key as any)}
            >
              <Text style={{ color: form[key] ? "#222" : "#999" }}>
                {form[key] || `Select ${label.toLowerCase()}`}
              </Text>
            </TouchableOpacity>

            {showDatePicker === key && (
              <DateTimePicker
                value={
                  form[key] && !isNaN(Date.parse(form[key]))
                    ? new Date(form[key])
                    : new Date()
                }
                mode="date"
                display="default"
                onChange={(event, selectedDate) => {
                  setShowDatePicker(null);

                  if (event.type === "set" && selectedDate) {
                    const formattedDate = [
                      selectedDate.getFullYear(),
                      String(selectedDate.getMonth() + 1).padStart(2, "0"),
                      String(selectedDate.getDate()).padStart(2, "0"),
                    ].join("-");

                    set(key, formattedDate);
                  }
                }}
              />
            )}
          </>
        ) : (
          <TextInput
            value={String(
              form[key] ??
              (key === "nature_of_activity" ? eodbAse?.nature_of_activity ?? "" : "")
            )}
            onChangeText={(value) => set(key, value)}
            keyboardType={keyboardType}
            multiline={multiline}
            placeholder={`Enter ${label.toLowerCase()}`}
            placeholderTextColor="#999"
            style={[
              s.input,
              multiline && s.multiline,
              errors[key] && s.inputError,
            ]}
          />
        )}

        {!!errors[key] && (
          <Text style={s.errorText}>{errors[key]}</Text>
        )}
      </View>
    );
  };

  // Checklist question with mandatory asterisk and inline error
  const choice = (label: string, key: string, number: string) => (
    <View style={s.checkItem} key={key}>
      <View style={s.checkItemHeading}>
        <View style={s.numberBadge}>
          <Text style={s.numberText}>{number}</Text>
        </View>

        <RequiredLabel>{label}</RequiredLabel>
      </View>

      <View style={s.options}>
        {["Yes", "No", "NA"].map((value) => (
          <TouchableOpacity
            key={value}
            onPress={() => set(key, value)}
            style={[
              s.option,
              form[key] === value && s.selected,
              errors[key] && s.optionError,
            ]}
          >
            <Text
              style={[
                s.optionText,
                form[key] === value && s.selectedText,
              ]}
            >
              {value}
            </Text>
          </TouchableOpacity>
        ))}
      </View>

      {!!errors[key] && (
        <Text style={s.errorText}>{errors[key]}</Text>
      )}

      <Text style={s.remarksLabel}>Remarks / Evidence</Text>

      <TextInput
        value={String(form[`${key}_remarks`] ?? "")}
        onChangeText={(value) => set(`${key}_remarks`, value)}
        multiline
        placeholder="Enter remarks / evidence"
        placeholderTextColor="#999"
        style={[s.input, s.remarks]}
      />
    </View>
  );

  // Photo picker
  const pickPhoto = async () => {
    try {
      const result = await DocumentPicker.getDocumentAsync({
        type: ["image/jpeg", "image/png", "image/jpg", "image/webp"],
        copyToCacheDirectory: true,
      });

      if (!result.canceled && result.assets?.[0]) {
        const selectedPhoto = result.assets[0];
        const allowedTypes = ["image/jpeg", "image/png", "image/jpg", "image/webp"];
        const extension = selectedPhoto.name?.split(".").pop()?.toLowerCase();
        const allowedExtensions = ["jpg", "jpeg", "png", "webp"];
        const validType =
          (selectedPhoto.mimeType && allowedTypes.includes(selectedPhoto.mimeType)) ||
          (extension && allowedExtensions.includes(extension));

        if (!validType) {
          Alert.alert("Invalid photo", "Please select a JPG, JPEG, PNG or WEBP image.");
          return;
        }

        if (selectedPhoto.size != null && selectedPhoto.size > 5 * 1024 * 1024) {
          Alert.alert("Photo too large", "The photo must not exceed 5 MB.");
          return;
        }

        setPhoto(selectedPhoto);
      }
    } catch (error) {
      console.log("Combined photo picker error", error);
      Alert.alert("Error", "Could not select the photo.");
    }
  };

  // Validate complete form
  const save = () => {
    const newErrors: Record<string, string> = {};

    // 1. Worker count validation
    const countFields = [
      {
        key: "combined_workers_direct",
        label: "Direct Workers",
      },
      {
        key: "combined_women_workers",
        label: "Women Workers",
      },
      {
        key: "combined_migrant_workers",
        label: "Migrant Workers",
      },
    ];

    countFields.forEach((field) => {
      const value = String(form[field.key] ?? "").trim();

      if (!value) {
        newErrors[field.key] = `${field.label} is required.`;
      } else if (!/^\d+$/.test(value)) {
        newErrors[field.key] =
          "Enter a valid whole number (0 or greater).";
      }
    });

    // 2. Nature of activity validation (required on website)
    if (!String(form.nature_of_activity ?? eodbAse?.nature_of_activity ?? "").trim()) {
      newErrors.nature_of_activity = "Nature of activity is required.";
    }

    // 3. Shifts validation
    if (!String(form.combined_shifts ?? "").trim()) {
      newErrors.combined_shifts = "Shifts is required.";
    }

    // 3. All 36 checklist questions
    CHECKLIST.forEach((section) => {
      section.items.forEach(([key, label]) => {
        if (!["Yes", "No", "NA"].includes(form[key])) {
          newErrors[key] =
            `Please select Yes, No, or NA for ${label}.`;
        }
      });
    });

    // 4. Violations observed
    if (!String(form.combined_violations_observed ?? "").trim()) {
      newErrors.combined_violations_observed =
        "Please enter the violations observed.";
    }

    // 5. Imminent danger
    if (!String(form.combined_imminent_danger ?? "").trim()) {
      newErrors.combined_imminent_danger =
        "Please enter whether there is imminent danger (Yes/No) and the action taken.";
    }

    // 6. Directions selection
    if (!["Yes", "No"].includes(hasDirections)) {
      newErrors.has_combined_directions =
        "Please select Yes or No.";
    }

    // 7. Direction text when directions are required
    if (
      hasDirections === "Yes" &&
      !directions.some((direction) => direction.trim() !== "")
    ) {
      newErrors.combined_directions =
        "Please enter at least one direction.";
    }

    // The website requires both dates only when directions are Yes.
    if (hasDirections === "Yes") {
      if (!String(form.combined_compliance_deadline ?? "").trim()) {
        newErrors.combined_compliance_deadline = "Compliance deadline is required.";
      }
      if (!String(form.combined_followup_date ?? "").trim()) {
        newErrors.combined_followup_date = "Follow-up inspection date is required.";
      }
    }

    // Display all errors below their respective fields
    setErrors(newErrors);

    if (Object.keys(newErrors).length > 0) {
      return;
    }

    // Save after all validation passes
    onSave?.({
      ...form,
      reference_number: form.reference_number || referenceNumber || "",
      registration_number:
        form.registration_number || eodbAse?.registration_number || "",
      nature_of_activity:
        form.nature_of_activity || eodbAse?.nature_of_activity || "",
      inspection_type: "combined",
      has_combined_directions: hasDirections,
      combined_directions:
        hasDirections === "Yes"
          ? directions.map((value) => value.trim()).filter(Boolean)
          : [],
      combined_compliance_deadline:
        hasDirections === "Yes" ? form.combined_compliance_deadline || "" : "",
      combined_followup_date:
        hasDirections === "Yes" ? form.combined_followup_date || "" : "",
      combined_violation_photo:
        photo || form.combined_violation_photo || null,
    });
  };

  return (
    <ScrollView
      style={s.scroll}
      contentContainerStyle={s.container}
      keyboardShouldPersistTaps="handled"
    >
      <Text style={s.title}>
        OSH CODE INSPECTION CHECKLIST - COMBINED FORM
        {"\n"}
        (Occupational Safety, Health and Working Conditions Code, 2020)
      </Text>

      <Heading title="Basic Inspection Details" />

      <ReadOnly label="UBIN" value={eodbCommon?.ubin} />

      <ReadOnly
        label="Application Reference Number"
        value={referenceNumber}
      />

      <ReadOnly
        label="Establishment Name"
        value={eodbCommon?.name_of_the_establishment}
      />

      <ReadOnly
        label="Submission Location"
        value={eodbCommon?.submission_location}
      />

      <ReadOnly
        label="Name of Inspector"
        value={
          inspectionRecord?.inspected_by ||
          common?.common_data?.inspector?.name
        }
      />

      <ReadOnly
        label="Designation of Inspector"
        value={common?.common_data?.inspector?.designation}
      />

      <ReadOnly
        label="Date of Inspection"
        value={
          inspectionRecord?.inspection_date ||
          common?.common_data?.inspector?.date
        }
      />

      <ReadOnly
        label="Time of Inspection"
        value={common?.common_data?.inspector?.time}
      />

      {common?.common_data?.gps_location && (
        <>
          <ReadOnly
            label="GPS Latitude"
            value={common.common_data.gps_location.latitude}
          />

          <ReadOnly
            label="GPS Longitude"
            value={common.common_data.gps_location.longitude}
          />
        </>
      )}

      <Heading title="Workforce and Other Details" />

      <ReadOnly
        label="Registration / License Number"
        value={
          form.registration_number ||
          eodbAse?.registration_number
        }
      />

      {input(
        "Nature of Activity",
        "nature_of_activity",
        "default",
        false,
        true
      )}

      {input(
        "Direct Workers",
        "combined_workers_direct",
        "number-pad",
        false,
        true
      )}

      {input(
        "Women Workers",
        "combined_women_workers",
        "number-pad",
        false,
        true
      )}

      {input(
        "Migrant Workers",
        "combined_migrant_workers",
        "number-pad",
        false,
        true
      )}

      {input(
        "Shifts",
        "combined_shifts",
        "default",
        false,
        true
      )}

      <Heading title="Inspection Checklist" />

      {CHECKLIST.map((section, sectionIndex) => (
        <View key={section.title} style={s.card}>
          <Text style={s.sectionHeading}>
            {section.title}
          </Text>

          {section.items.map(([key, label], index) => {
            const sectionLetter = ["A", "B", "C", "D"][sectionIndex];
            return choice(label, key, `${sectionLetter}${index + 1}`);
          })}
        </View>
      ))}

      <Heading title="Findings and Action" />

      {input(
        "Violations Observed",
        "combined_violations_observed",
        "default",
        true,
        true
      )}

      {/* Imminent danger */}
      {input(
        "Imminent danger? (Y/N) and action taken",
        "combined_imminent_danger",
        "default",
        true,
        true
      )}

      {/* Violation evidence photo */}
      <View style={s.field}>
  <Text style={s.label}>Violation Evidence Photo</Text>

  {(photo || form.combined_violation_photo) && (
    <View style={{ marginTop: 10, marginBottom: 10 }}>
      {photo?.uri ? (
        <Image
          source={{ uri: photo.uri }}
          style={{ width: 220, height: 160, borderRadius: 8 }}
          resizeMode="contain"
        />
      ) : typeof form.combined_violation_photo === "string" ? (
        <PrivateFileImage path={form.combined_violation_photo} />
      ) : null}
    </View>
  )}

  <TouchableOpacity style={s.upload} onPress={pickPhoto}>
    <Text style={s.uploadText}>
      {photo?.name || "Select Photo"}
    </Text>
  </TouchableOpacity>
</View>

      {/* Directions required */}
      <View style={s.field}>
        <RequiredLabel>
          Are any directions required?
        </RequiredLabel>

        <View style={s.options}>
          {["Yes", "No"].map((value) => (
            <TouchableOpacity
              key={value}
              onPress={() => updateHasDirections(value)}
              style={[
                s.option,
                hasDirections === value && s.selected,
                errors.has_combined_directions &&
                s.optionError,
              ]}
            >
              <Text
                style={[
                  s.optionText,
                  hasDirections === value &&
                  s.selectedText,
                ]}
              >
                {value}
              </Text>
            </TouchableOpacity>
          ))}
        </View>

        {!!errors.has_combined_directions && (
          <Text style={s.errorText}>
            {errors.has_combined_directions}
          </Text>
        )}
      </View>

      {/* Directions text */}
      {hasDirections === "Yes" && (
        <>
          <RequiredLabel>Directions</RequiredLabel>

          {directions.map((value, index) => (
            <View key={index} style={s.directionRow}>
              <TextInput
                value={value}
                onChangeText={(text) =>
                  updateDirection(index, text)
                }
                multiline
                placeholder={`Direction ${index + 1}`}
                placeholderTextColor="#999"
                style={[
                  s.input,
                  s.directionInput,
                  errors.combined_directions &&
                  s.inputError,
                ]}
              />

              {directions.length > 1 && (
                <TouchableOpacity
                  onPress={() => {
                    setDirections((prev) =>
                      prev.filter((_, i) => i !== index)
                    );

                    if (
                      directions.filter((_, i) => i !== index)
                        .some((item) => item.trim())
                    ) {
                      setErrors((prev) => {
                        const updated = { ...prev };
                        delete updated.combined_directions;
                        return updated;
                      });
                    }
                  }}
                  style={s.remove}
                >
                  <Text style={s.removeText}>−</Text>
                </TouchableOpacity>
              )}
            </View>
          ))}

          {!!errors.combined_directions && (
            <Text style={s.errorText}>
              {errors.combined_directions}
            </Text>
          )}

          <TouchableOpacity
            style={s.add}
            onPress={() =>
              setDirections((prev) => [...prev, ""])
            }
          >
            <Text style={s.addText}>
              + Add Direction
            </Text>
          </TouchableOpacity>
        </>
      )}

      {hasDirections === "Yes" && (
        <>
          {input(
            "Compliance Deadline",
            "combined_compliance_deadline",
            "date",
            false,
            true
          )}

          {input(
            "Follow-up Inspection Date",
            "combined_followup_date",
            "date",
            false,
            true
          )}
        </>
      )}

      <ReadOnly
        label="Authorised Signatory Name"
        value={
          common?.common_data?.employer
            ?.authorised_signatory_name ||
          form.authorised_signatory_name
        }
      />

      <ReadOnly
        label="Authorised Signatory Designation"
        value={
          common?.common_data?.employer
            ?.authorised_signatory_designation ||
          form.authorised_signatory_designation
        }
      />

      {/* Buttons */}
      <View style={s.buttons}>
        {onBack && (
          <TouchableOpacity
            style={s.back}
            onPress={onBack}
          >
            <Text style={s.buttonText}>Back</Text>
          </TouchableOpacity>
        )}

        <TouchableOpacity
          style={s.save}
          onPress={save}
        >
          <Text style={s.buttonText}>
            Save Combined Inspection
          </Text>
        </TouchableOpacity>
      </View>
    </ScrollView>
  );
}

// Mandatory field label with red asterisk
function RequiredLabel({
  children,
}: {
  children: string;
}) {
  return (
    <Text style={s.label}>
      {children}
      <Text style={s.requiredStar}> *</Text>
    </Text>
  );
}

// Read-only field
function ReadOnly({
  label,
  value,
}: {
  label: string;
  value: any;
}) {
  return (
    <View style={s.field}>
      <Text style={s.label}>{label}</Text>

      <View style={s.readOnlyValue}>
        <Text style={s.readOnlyText}>
          {value === null ||
            value === undefined ||
            value === ""
            ? "-"
            : String(value)}
        </Text>
      </View>
    </View>
  );
}

// Section heading
function Heading({ title }: { title: string }) {
  return <Text style={s.heading}>{title}</Text>;
}

// Styles
const s = StyleSheet.create({
  scroll: {
    flex: 1,
    backgroundColor: "#f5f5f5",
  },

  container: {
    padding: 16,
    paddingBottom: 50,
  },

  title: {
    fontSize: 21,
    fontWeight: "700",
    color: "#1a1a4e",
    textAlign: "center",
    marginBottom: 6,
  },

  subtitle: {
    fontSize: 12,
    color: "#666",
    textAlign: "center",
    lineHeight: 18,
    marginBottom: 14,
  },

  heading: {
    backgroundColor: "#1a1a4e",
    color: "#fff",
    fontSize: 15,
    fontWeight: "700",
    padding: 11,
    borderRadius: 7,
    marginTop: 15,
    marginBottom: 12,
  },

  card: {
    backgroundColor: "#fff",
    borderRadius: 9,
    padding: 12,
    marginBottom: 12,
    borderWidth: 1,
    borderColor: "#e5e5e5",
  },

  sectionHeading: {
    color: "#1a1a4e",
    fontSize: 14,
    fontWeight: "700",
    marginBottom: 10,
  },

  field: {
    marginBottom: 13,
  },

  readOnlyValue: {
    borderWidth: 1,
    borderColor: "#e0e0e0",
    backgroundColor: "#eeeeee",
    borderRadius: 7,
    paddingHorizontal: 11,
    paddingVertical: 11,
    minHeight: 43,
    justifyContent: "center",
  },

  readOnlyText: {
    color: "#444",
    fontSize: 14,
  },

  checkItem: {
    marginBottom: 18,
    paddingBottom: 14,
    borderBottomWidth: 1,
    borderBottomColor: "#eeeeee",
  },

  checkItemHeading: {
    flexDirection: "row",
    alignItems: "flex-start",
    gap: 9,
    marginBottom: 9,
  },

  numberBadge: {
    minWidth: 27,
    height: 27,
    borderRadius: 14,
    backgroundColor: "#e8eefc",
    alignItems: "center",
    justifyContent: "center",
    marginTop: 1,
  },

  numberText: {
    color: "#1a1a4e",
    fontSize: 12,
    fontWeight: "700",
  },

  label: {
    color: "#333",
    fontSize: 13,
    fontWeight: "600",
    marginBottom: 6,
    flex: 1,
  },

  requiredStar: {
    color: "red",
    fontWeight: "bold",
  },

  errorText: {
    color: "#d32f2f",
    fontSize: 12,
    marginTop: 5,
    fontWeight: "500",
  },

  inputError: {
    borderColor: "#d32f2f",
  },

  optionError: {
    borderColor: "#d32f2f",
  },

  remarksLabel: {
    color: "#666",
    fontSize: 12,
    fontWeight: "600",
    marginTop: 9,
    marginBottom: 5,
  },

  input: {
    borderWidth: 1,
    borderColor: "#d5d5d5",
    backgroundColor: "#fff",
    borderRadius: 7,
    paddingHorizontal: 11,
    paddingVertical: 10,
    color: "#222",
    fontSize: 14,
    minHeight: 43,
  },

  multiline: {
    minHeight: 78,
    textAlignVertical: "top",
  },

  remarks: {
    minHeight: 55,
    marginTop: 7,
    textAlignVertical: "top",
  },

  options: {
    flexDirection: "row",
    gap: 8,
    marginBottom: 2,
  },

  option: {
    borderWidth: 1,
    borderColor: "#bbb",
    borderRadius: 7,
    paddingVertical: 8,
    paddingHorizontal: 17,
    backgroundColor: "#fff",
  },

  selected: {
    backgroundColor: "#1f928c",
    borderColor: "#1f928c",
  },

  optionText: {
    color: "#444",
    fontWeight: "600",
    fontSize: 13,
  },

  selectedText: {
    color: "#fff",
  },

  upload: {
    borderWidth: 1,
    borderStyle: "dashed",
    borderColor: "#1f928c",
    borderRadius: 7,
    padding: 13,
    backgroundColor: "#f7fffe",
  },

  uploadText: {
    color: "#1f928c",
    fontWeight: "600",
    textAlign: "center",
  },

  directionRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
    marginBottom: 8,
  },

  directionInput: {
    flex: 1,
    minHeight: 60,
    textAlignVertical: "top",
  },

  remove: {
    width: 36,
    height: 36,
    borderRadius: 18,
    backgroundColor: "#fdecea",
    alignItems: "center",
    justifyContent: "center",
  },

  removeText: {
    color: "#c62828",
    fontSize: 23,
    fontWeight: "700",
  },

  add: {
    alignSelf: "flex-start",
    paddingVertical: 9,
    paddingHorizontal: 12,
    borderRadius: 6,
    backgroundColor: "#e8f5f4",
    marginBottom: 12,
  },

  addText: {
    color: "#167a75",
    fontWeight: "700",
  },

  buttons: {
    flexDirection: "row",
    gap: 10,
    marginTop: 18,
  },

  back: {
    flex: 1,
    backgroundColor: "#777",
    padding: 14,
    borderRadius: 8,
    alignItems: "center",
  },

  save: {
    flex: 2,
    backgroundColor: "#1f928c",
    padding: 14,
    borderRadius: 8,
    alignItems: "center",
  },

  buttonText: {
    color: "#fff",
    fontWeight: "700",
  },
});
