import { Feather } from "@expo/vector-icons";
import AsyncStorage from "@react-native-async-storage/async-storage";
import DateTimePicker from "@react-native-community/datetimepicker";
import { router } from "expo-router";
import React, { useEffect, useRef, useState } from "react";
import {
  ActivityIndicator,
  Alert,
  Animated,
  Dimensions,
  FlatList,
  Platform,
  StatusBar,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import AppHeader from "../components/AppHeader";

import { API } from "../services/api";

const { width } = Dimensions.get("window");
const STATUS_BAR_HEIGHT = StatusBar.currentHeight || 0;
const BOTTOM_NAV_HEIGHT = Platform.OS === "ios" ? 20 : 32;

const Icons = {
  Calendar: () => <Feather name="calendar" size={14} color="#fff" />,
  FileText: () => <Feather name="file-text" size={14} color="#fff" />,
  MapPin: () => <Feather name="map-pin" size={12} color="#666" />,
  Clock: () => <Feather name="clock" size={12} color="#666" />,
  ChevronRight: () => <Feather name="chevron-right" size={16} color="#fff" />,
  ChevronLeft: () => <Feather name="chevron-left" size={16} color="#fff" />,
  Inbox: () => <Feather name="inbox" size={40} color="#ccc" />,
  ArrowLeft: () => <Feather name="arrow-left" size={20} color="#fff" />,
  Search: () => <Feather name="search" size={16} color="#666" />,
  X: () => <Feather name="x" size={16} color="#666" />,
  Filter: () => <Feather name="filter" size={14} color="#fff" />,
  ChevronDown: () => <Feather name="chevron-down" size={16} color="#666" />,
};

export default function ApplicationsScreen() {
  const [allApplications, setAllApplications] = useState<any[]>([]);
  const [filteredApplications, setFilteredApplications] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);

  const [searchQuery, setSearchQuery] = useState("");
  const [debouncedSearch, setDebouncedSearch] = useState("");
  const [selectedLocation, setSelectedLocation] = useState("");
  const [locations, setLocations] = useState<string[]>([]);
  const [showLocationDropdown, setShowLocationDropdown] = useState(false);

  const [activeFilters, setActiveFilters] = useState<
    ("complaint" | "draft")[]
  >([]);
  const [currentPage, setCurrentPage] = useState(1);
  const ITEMS_PER_PAGE = 10;

  const fadeAnim = useRef(new Animated.Value(0)).current;

  useEffect(() => {
    const timer = setTimeout(() => setDebouncedSearch(searchQuery), 500);
    return () => clearTimeout(timer);
  }, [searchQuery]);

  useEffect(() => {
    loadApplications();
  }, []);

  useEffect(() => {
    filterApplications();
  }, [
    debouncedSearch,
    selectedLocation,
    allApplications,
    activeFilters,
  ]);

  useEffect(() => {
    if (!loading) {
      Animated.timing(fadeAnim, {
        toValue: 1,
        duration: 400,
        useNativeDriver: true,
      }).start();
    }
  }, [loading]);

  const loadApplications = async () => {
    try {
      const token = await AsyncStorage.getItem("token");
      const response = await API.get("/applications", {
        headers: { Authorization: `Bearer ${token}` },
      });

      const data = response.data.data || [];
      console.log("Applications response:", data);
      setAllApplications(data);

      const uniqueLocations = [
        ...new Set(
          data.map((item: any) => item.submission_location).filter(Boolean),
        ),
      ];
      setLocations(uniqueLocations as string[]);
    } catch (error: any) {
      console.log(error?.response?.data);
      Alert.alert("Error", "Failed to load applications");
    } finally {
      setLoading(false);
    }
  };

  const filterApplications = () => {
    let filtered = [...allApplications];

    if (debouncedSearch) {
      const query = debouncedSearch.toLowerCase();

      filtered = filtered.filter(
        (item) =>
          item.appl_ref_no?.toLowerCase().includes(query) ||
          item.name_of_the_establishment?.toLowerCase().includes(query)
      );
    }

    if (selectedLocation) {
      filtered = filtered.filter(
        (item) => item.submission_location === selectedLocation
      );
    }

    if (activeFilters.includes("complaint")) {
      filtered = filtered.filter(
        (item) =>
          item.is_complaint_based === true ||
          item.is_complaint_based === 1 ||
          item.is_complaint_based === "1"
      );
    }

    // Draft filter
    if (activeFilters.includes("draft")) {
      filtered = filtered.filter(
        (item) =>
          item.draft_status?.trim().toUpperCase() === "DRAFT"
      );
    }

    setFilteredApplications(filtered);
    setCurrentPage(1);
  };
  const toggleFilter = (filter: "complaint" | "draft") => {
    setActiveFilters((prev) =>
      prev.includes(filter)
        ? prev.filter((item) => item !== filter)
        : [...prev, filter]
    );
  };

  const totalPages = Math.ceil(filteredApplications.length / ITEMS_PER_PAGE);
  const startIndex = (currentPage - 1) * ITEMS_PER_PAGE;
  const paginatedData = filteredApplications.slice(
    startIndex,
    startIndex + ITEMS_PER_PAGE,
  );

  const goToPage = (page: number) => {
    if (page >= 1 && page <= totalPages) setCurrentPage(page);
  };

  const clearSearch = () => {
    setSearchQuery("");
    setDebouncedSearch("");
  };

  const clearLocationFilter = () => {
    setSelectedLocation("");
    setShowLocationDropdown(false);
  };

  const saveInspectionDate = async (
    applRefNo: string,
    inspectionDate: string,
    onSuccess: () => void,
  ) => {
    try {
      const token = await AsyncStorage.getItem("token");
      await API.post(
        "/set-inspection-date",
        { appl_ref_no: applRefNo, inspection_date: inspectionDate },
        { headers: { Authorization: `Bearer ${token}` } },
      );
      Alert.alert("Success", "Inspection Date Saved Successfully");
      onSuccess();
    } catch (error: any) {
      console.log("FULL ERROR:", error?.response?.data);
      Alert.alert(
        "Error",
        error?.response?.data?.message || "Failed to Save Inspection Date",
      );
    }
  };

  if (loading) {
    return (
      <SafeAreaView
        style={[styles.container, styles.center]}
        edges={["left", "right"]}
      >

        <StatusBar barStyle="light-content" backgroundColor="#1a1a4e" />
        <ActivityIndicator size="large" color="#1a1a4e" />
        <Text style={styles.loadingText}>Loading Applications...</Text>
      </SafeAreaView>
    );
  }

  return (
    <SafeAreaView style={styles.container} edges={["left", "right", "bottom"]}>
      <StatusBar barStyle="light-content" backgroundColor="#1a1a4e" />

      {/* ✅ FIXED: AppHeader at top */}
      <AppHeader />

      {/* ✅ FIXED: Page header as a separate white/light section below AppHeader */}
      <View style={styles.pageHeader}>
        <TouchableOpacity
          style={styles.backButton}
          onPress={() => router.back()}
        >
          <Feather name="arrow-left" size={20} color="#1a1a4e" />
        </TouchableOpacity>
        <View style={styles.pageHeaderCenter}>
          <Text style={styles.pageHeaderTitle}>In Queue • {filteredApplications.length}</Text>
          {/* <Text style={styles.pageHeaderSubtitle}>
            In Queue • {filteredApplications.length}
          </Text> */}
        </View>
        <View style={styles.pageHeaderRight} />
      </View>

      {/* Search & Filter Section */}
      <View style={styles.filterContainer}>
        <View style={styles.searchWrapper}>
          <Icons.Search />
          <TextInput
            style={styles.searchInput}
            placeholder="Search by ref no, establishment..."
            placeholderTextColor="#999"
            value={searchQuery}
            onChangeText={setSearchQuery}
            returnKeyType="search"
          />
          {searchQuery.length > 0 && (
            <TouchableOpacity onPress={clearSearch}>
              <Icons.X />
            </TouchableOpacity>
          )}
        </View>

        <View style={styles.locationFilterWrapper}>
          <TouchableOpacity
            style={styles.locationDropdown}
            onPress={() => setShowLocationDropdown(!showLocationDropdown)}
          >
            <View style={styles.locationDropdownLeft}>
              <Feather name="filter" size={14} color="#1a1a4e" />
              <Text
                style={[
                  styles.locationDropdownText,
                  selectedLocation && styles.locationDropdownTextActive,
                ]}
                numberOfLines={1}
              >
                {selectedLocation || "Filter by Location"}
              </Text>
            </View>
            <Feather
              name={showLocationDropdown ? "chevron-up" : "chevron-down"}
              size={16}
              color="#666"
            />
          </TouchableOpacity>

          {selectedLocation ? (
            <TouchableOpacity
              style={styles.clearFilterBtn}
              onPress={clearLocationFilter}
            >
              <Icons.X />
            </TouchableOpacity>
          ) : null}
        </View>
        <View style={styles.extraFiltersRow}>

          {/* ALL */}
          <TouchableOpacity
            style={[
              styles.allFilter,
              activeFilters.length === 0 && styles.allFilterActive,
            ]}
            onPress={() => setActiveFilters([])}
          >
            <Feather
              name="layers"
              size={14}
              color={activeFilters.length === 0 ? "#fff" : "#1a1a4e"}
            />

            <Text
              style={[
                styles.allFilterText,
                activeFilters.length === 0 && styles.filterActiveText,
              ]}
            >
              All
            </Text>
          </TouchableOpacity>

          {/* COMPLAINT */}
          <TouchableOpacity
            style={[
              styles.complaintFilter,
              activeFilters.includes("complaint") &&
              styles.complaintFilterActive,
            ]}
            onPress={() => toggleFilter("complaint")}
          >
            <Feather
              name="alert-circle"
              size={14}
              color={
                activeFilters.includes("complaint")
                  ? "#fff"
                  : "#5B4BC4"
              }
            />

            <Text
              style={[
                styles.complaintFilterText,
                activeFilters.includes("complaint") &&
                styles.filterActiveText,
              ]}
            >
              Complaint
            </Text>
          </TouchableOpacity>

          {/* DRAFT */}
          <TouchableOpacity
            style={[
              styles.draftFilter,
              activeFilters.includes("draft") &&
              styles.draftFilterActive,
            ]}
            onPress={() => toggleFilter("draft")}
          >
            <Feather
              name="file-text"
              size={14}
              color={
                activeFilters.includes("draft")
                  ? "#fff"
                  : "#D97706"
              }
            />

            <Text
              style={[
                styles.draftFilterText,
                activeFilters.includes("draft") &&
                styles.filterActiveText,
              ]}
            >
              Draft
            </Text>
          </TouchableOpacity>

        </View>
      </View>

      {/* Location Dropdown */}
      {showLocationDropdown && locations.length > 0 && (
        <View style={styles.dropdownContainer}>
          <FlatList
            data={locations}
            keyExtractor={(item) => item}
            renderItem={({ item }) => (
              <TouchableOpacity
                style={[
                  styles.dropdownItem,
                  selectedLocation === item && styles.dropdownItemActive,
                ]}
                onPress={() => {
                  setSelectedLocation(item);
                  setShowLocationDropdown(false);
                }}
              >
                <Text
                  style={[
                    styles.dropdownItemText,
                    selectedLocation === item && styles.dropdownItemTextActive,
                  ]}
                  numberOfLines={1}
                >
                  {item}
                </Text>
                {selectedLocation === item && (
                  <Feather name="check" size={14} color="#1a1a4e" />
                )}
              </TouchableOpacity>
            )}
            style={styles.dropdownList}
            showsVerticalScrollIndicator={true}
          />
        </View>
      )}

      {/* Content */}
      <Animated.View style={{ flex: 1, opacity: fadeAnim }}>
        <FlatList
          data={paginatedData}
          keyExtractor={(item) => item.appl_ref_no}
          contentContainerStyle={styles.listContent}
          renderItem={({ item, index }) => (
            <ApplicationCard
              item={item}
              index={index}
              onSave={saveInspectionDate}
            />
          )}
          ListEmptyComponent={
            <View style={styles.emptyState}>
              <Icons.Inbox />
              <Text style={styles.emptyTitle}>No Applications Found</Text>
              <Text style={styles.emptySubtitle}>
                {searchQuery ||
                  selectedLocation ||
                  activeFilters.length > 0
                  ? "Try adjusting your search or filters"
                  : "Check back later for new items"}
              </Text>
            </View>
          }
        />
      </Animated.View>

      {/* Pagination Footer */}
      {totalPages > 1 && (
        <View style={styles.paginationWrapper}>
          <View style={styles.paginationContainer}>
            <TouchableOpacity
              style={[
                styles.pageButton,
                currentPage === 1 && styles.pageButtonDisabled,
              ]}
              onPress={() => goToPage(currentPage - 1)}
              disabled={currentPage === 1}
            >
              <Icons.ChevronLeft />
            </TouchableOpacity>

            <View style={styles.pageNumbers}>
              {Array.from({ length: totalPages }, (_, i) => i + 1)
                .filter(
                  (page) =>
                    page === 1 ||
                    page === totalPages ||
                    (page >= currentPage - 1 && page <= currentPage + 1),
                )
                .map((page, index, arr) => (
                  <React.Fragment key={page}>
                    {index > 0 && arr[index - 1] !== page - 1 && (
                      <Text style={styles.pageEllipsis}>...</Text>
                    )}
                    <TouchableOpacity
                      style={[
                        styles.pageNumberButton,
                        currentPage === page && styles.pageNumberButtonActive,
                      ]}
                      onPress={() => goToPage(page)}
                    >
                      <Text
                        style={[
                          styles.pageNumberText,
                          currentPage === page && styles.pageNumberTextActive,
                        ]}
                      >
                        {page}
                      </Text>
                    </TouchableOpacity>
                  </React.Fragment>
                ))}
            </View>

            <TouchableOpacity
              style={[
                styles.pageButton,
                currentPage === totalPages && styles.pageButtonDisabled,
              ]}
              onPress={() => goToPage(currentPage + 1)}
              disabled={currentPage === totalPages}
            >
              <Icons.ChevronRight />
            </TouchableOpacity>
          </View>
        </View>
      )}

      {/* Bottom Spacer for Android Home Button */}
      <View style={styles.bottomSpacer} />
    </SafeAreaView>
  );
}

function ApplicationCard({
  item,
  index,
  onSave,
}: {
  item: any;
  index: number;
  onSave: (refNo: string, date: string, onSuccess: () => void) => void;
}) {
  const [inspectionDate, setInspectionDate] = useState(
    item.inspection_scheduled_on || "",
  );
  const [showPicker, setShowPicker] = useState(false);
  const [isDateSaved, setIsDateSaved] = useState(
    !!item.inspection_scheduled_on,
  );

  const cardAnim = useRef(new Animated.Value(0)).current;

  useEffect(() => {
    Animated.timing(cardAnim, {
      toValue: 1,
      duration: 400,
      delay: index * 80,
      useNativeDriver: true,
    }).start();
  }, []);

  const handleSave = () => {
    if (!inspectionDate) {
      Alert.alert("Validation", "Please select an inspection date");
      return;
    }
    onSave(item.appl_ref_no, inspectionDate, () => setIsDateSaved(true));
  };

  const onDateChange = (event: any, selectedDate?: Date) => {
    if (Platform.OS === "android") {
      setShowPicker(false);
      if (event.type === "dismissed") return;
      if (selectedDate) {
        setInspectionDate(selectedDate.toISOString().split("T")[0]);
      }
    } else if (selectedDate) {
      setInspectionDate(selectedDate.toISOString().split("T")[0]);
    }
  };
  const isDraft =
    item.draft_status?.trim().toUpperCase() === "DRAFT";

  const isComplaint =
    item.is_complaint_based === true ||
    item.is_complaint_based === 1 ||
    item.is_complaint_based === "1";

  return (
    <Animated.View
      style={[
        styles.cardContainer,
        {
          opacity: cardAnim,
          transform: [
            {
              translateY: cardAnim.interpolate({
                inputRange: [0, 1],
                outputRange: [30, 0],
              }),
            },
          ],
        },
      ]}
    >
      <View style={styles.card}>
        {/* Card Header */}
        <View style={styles.cardHeader}>
          <View style={styles.refBadge}>
            <Text style={styles.refBadgeText} numberOfLines={1}>
              {item.appl_ref_no}
            </Text>
          </View>
          <View
            style={[
              styles.statusBadge,
              isDateSaved ? styles.statusSaved : styles.statusPending,
            ]}
          >
            <Text
              style={[
                styles.statusText,
                isDateSaved ? styles.statusSavedText : styles.statusPendingText,
              ]}
            >
              {isDateSaved ? "Scheduled" : "Pending"}
            </Text>
          </View>
        </View>

        {/* Card Body */}
        <View style={styles.cardBody}>

          {/* Establishment Name */}
          <Text style={styles.establishment} numberOfLines={2}>
            {item.name_of_the_establishment}
          </Text>
          {(isDraft || isComplaint) && (
            <View style={styles.applicationTypeRow}>
              {isDraft && (
                <View style={styles.draftBadge}>
                  <Feather name="file-text" size={12} color="#B45309" />
                  <Text style={styles.draftBadgeText}>Draft</Text>
                </View>
              )}

              {isComplaint && (
                <View style={styles.complaintBadge}>
                  <Feather name="alert-circle" size={12} color="#B91C1C" />
                  <Text style={styles.complaintBadgeText}>Complaint</Text>
                </View>
              )}
            </View>
          )}

          {/* Service Name */}
          <View style={styles.detailRow}>
            <View style={styles.detailIcon}>
              <Feather name="briefcase" size={15} color="#555b85" />
            </View>
            <View style={styles.detailContent}>
              <Text style={styles.detailLabel}>Service Name</Text>
              <Text style={styles.detailValue}>
                {item.service_name || "N/A"}
              </Text>
            </View>
          </View>

          {/* Location */}
          <View style={styles.detailRow}>
            <View style={styles.detailIcon}>
              <Feather name="map-pin" size={15} color="#555b85" />
            </View>
            <View style={styles.detailContent}>
              <Text style={styles.detailLabel}>Submission Location</Text>
              <Text style={styles.detailValue}>
                {item.submission_location || "N/A"}
              </Text>
            </View>
          </View>

          {/* Submission Date */}
          <View style={styles.detailRow}>
            <View style={styles.detailIcon}>
              <Feather name="calendar" size={15} color="#555b85" />
            </View>
            <View style={styles.detailContent}>
              <Text style={styles.detailLabel}>Submission Date</Text>
              <Text style={styles.detailValue}>
                {item.submission_date || "N/A"}
              </Text>
            </View>
          </View>

          {/* Workers Highlight */}
          <View style={styles.workerHighlight}>
            <View style={styles.workerIcon}>
              <Feather name="users" size={21} color="#fff" />
            </View>

            <View style={{ flex: 1 }}>
              <Text style={styles.workerLabel}>
                TOTAL NUMBER OF WORKERS
              </Text>
              <Text style={styles.workerCount}>
                {item.no_of_workers ?? "N/A"}
              </Text>
            </View>

            <Text style={styles.workerUnit}>Workers</Text>
          </View>

        </View>


        {/* Divider */}
        <View style={styles.divider} />

        {/* Inspection Date Section */}
        <View style={styles.dateSection}>
          <Text style={styles.dateLabel}>Inspection Date</Text>

          <TouchableOpacity
            style={[styles.dateInput, isDateSaved && styles.dateInputSaved]}
            onPress={() => !isDateSaved && setShowPicker(true)}
            disabled={isDateSaved}
            activeOpacity={isDateSaved ? 1 : 0.7}
          >
            <View style={styles.dateInputLeft}>
              <Feather
                name="calendar"
                size={14}
                color={isDateSaved ? "#2ECC71" : "#1a1a4e"}
              />
              <Text
                style={[
                  styles.dateInputText,
                  isDateSaved && styles.dateInputTextSaved,
                ]}
              >
                {inspectionDate
                  ? new Date(inspectionDate).toLocaleDateString("en-GB", {
                    day: "2-digit",
                    month: "short",
                    year: "numeric",
                  })
                  : "Select Date"}
              </Text>
            </View>
            {isDateSaved && (
              <View style={styles.savedIcon}>
                <Feather name="check-circle" size={16} color="#2ECC71" />
              </View>
            )}
          </TouchableOpacity>

          {showPicker && !isDateSaved && (
            <DateTimePicker
              value={inspectionDate ? new Date(inspectionDate) : new Date()}
              mode="date"
              minimumDate={new Date()}
              onChange={onDateChange}
            />
          )}

          {/* Action Buttons */}
          {!isDateSaved ? (
            <TouchableOpacity
              style={styles.saveButton}
              onPress={handleSave}
              activeOpacity={0.8}
            >
              <Icons.Calendar />
              <Text style={styles.saveButtonText}>Save Date</Text>
            </TouchableOpacity>
          ) : (
            <TouchableOpacity
              style={styles.formButton}
              activeOpacity={0.8}
              onPress={() =>
                router.push({
                  pathname: "/inspection-form",
                  params: { refNo: item.appl_ref_no },
                })
              }
            >
              <Icons.FileText />
              <Text style={styles.formButtonText}>Inspection Form</Text>
              <Icons.ChevronRight />
            </TouchableOpacity>
          )}
        </View>
      </View>
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: "#f0f2f5",
  },
  center: {
    justifyContent: "center",
    alignItems: "center",
  },
  loadingText: {
    marginTop: 12,
    fontSize: 14,
    color: "#666",
    fontWeight: "500",
  },
  // ✅ FIXED: Page header — white background, separate from AppHeader
  pageHeader: {
    backgroundColor: "#fff",
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    paddingHorizontal: 16,
    paddingVertical: 12,
    borderBottomWidth: 1,
    borderBottomColor: "#e8eaf6",
  },
  backButton: {
    width: 36,
    height: 36,
    borderRadius: 18,
    backgroundColor: "#f0f2f5",
    justifyContent: "center",
    alignItems: "center",
  },
  pageHeaderCenter: {
    alignItems: "center",
    flex: 1,
  },
  pageHeaderTitle: {
    color: "#1a1a4e",
    fontSize: 18,
    fontWeight: "700",
  },
  pageHeaderSubtitle: {
    color: "#888",
    fontSize: 12,
    fontWeight: "500",
    marginTop: 2,
  },
  pageHeaderRight: {
    width: 36,
  },
  // Filter Section
  filterContainer: {
    backgroundColor: "#fff",
    paddingHorizontal: 14,
    paddingVertical: 8,
    borderBottomWidth: 1,
    borderBottomColor: "#e8eaf6",
    gap: 7,
  },
  searchWrapper: {
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: "#f5f6f8",
    borderRadius: 9,
    paddingHorizontal: 11,
    paddingVertical: 7,
    gap: 8,
  },
  locationDropdown: {
    flex: 1,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    backgroundColor: "#f5f6f8",
    borderRadius: 9,
    paddingHorizontal: 11,
    paddingVertical: 7,
  },
  searchInput: {
    flex: 1,
    fontSize: 14,
    color: "#1a1a4e",
    fontWeight: "500",
    paddingVertical: 0,
  },
  locationFilterWrapper: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
  },

  locationDropdownLeft: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
    flex: 1,
  },
  locationDropdownText: {
    fontSize: 13,
    color: "#999",
    fontWeight: "500",
    flex: 1,
  },
  locationDropdownTextActive: {
    color: "#1a1a4e",
    fontWeight: "600",
  },
  clearFilterBtn: {
    width: 36,
    height: 36,
    borderRadius: 18,
    backgroundColor: "#ffebee",
    justifyContent: "center",
    alignItems: "center",
  },
  // Dropdown
  dropdownContainer: {
    backgroundColor: "#fff",
    marginHorizontal: 16,
    marginTop: -6,
    marginBottom: 8,
    borderRadius: 10,
    borderWidth: 1,
    borderColor: "#e8eaf6",
    maxHeight: 180,
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 6,
    elevation: 3,
  },
  dropdownList: {
    paddingVertical: 4,
  },
  dropdownItem: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    paddingHorizontal: 12,
    paddingVertical: 10,
    borderBottomWidth: 1,
    borderBottomColor: "#f0f2f5",
  },
  dropdownItemActive: {
    backgroundColor: "#e8eaf6",
  },
  dropdownItemText: {
    fontSize: 13,
    color: "#333",
    fontWeight: "500",
    flex: 1,
  },
  dropdownItemTextActive: {
    color: "#1a1a4e",
    fontWeight: "700",
  },
  // List
  listContent: {
    padding: 16,
    paddingBottom: 8,
  },
  // Card
  cardContainer: {
    marginBottom: 12,
  },
  card: {
    backgroundColor: "#fff",
    borderRadius: 16,
    shadowColor: "#1a1a4e",
    shadowOffset: { width: 0, height: 3 },
    shadowOpacity: 0.08,
    shadowRadius: 10,
    elevation: 4,
    overflow: "hidden",
  },

  cardHeader: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    padding: 16,
    paddingBottom: 12,
  },

  cardBody: {
    paddingHorizontal: 16,
    paddingBottom: 16,
  },

  establishment: {
    fontSize: 16,
    fontWeight: "800",
    color: "#1a1a4e",
    lineHeight: 23,
    marginBottom: 5,
  },

  dateSection: {
    padding: 16,
    backgroundColor: "#f8f9fc",
    borderTopWidth: 1,
    borderTopColor: "#edf0f5",
  },

  dateLabel: {
    fontSize: 11,
    fontWeight: "800",
    color: "#1a1a4e",
    textTransform: "uppercase",
    letterSpacing: 0.7,
    marginBottom: 10,
  },

  dateInput: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    backgroundColor: "#fff",
    borderWidth: 1,
    borderColor: "#dfe3ed",
    borderRadius: 11,
    padding: 13,
    marginBottom: 10,
  },

  saveButton: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 8,
    backgroundColor: "#1a1a4e",
    padding: 13,
    borderRadius: 11,
    elevation: 2,
  },

  formButton: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 8,
    backgroundColor: "#208b59",
    padding: 13,
    borderRadius: 11,
    elevation: 2,
  },
  refBadge: {
    backgroundColor: "#f0f2f5",
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 6,
    flex: 1,
    marginRight: 8,
  },
  refBadgeText: {
    color: "#1a1a4e",
    fontSize: 11,
    fontWeight: "700",
  },
  statusBadge: {
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: 12,
  },
  statusPending: {
    backgroundColor: "#fff3e0",
  },
  statusSaved: {
    backgroundColor: "#e8f5e9",
  },
  statusText: {
    fontSize: 10,
    fontWeight: "700",
    textTransform: "uppercase",
    letterSpacing: 0.5,
  },
  statusPendingText: {
    color: "#e65100",
  },
  statusSavedText: {
    color: "#2e7d32",
  },


  infoRow: {
    flexDirection: "row",
    alignItems: "center",
    marginTop: 4,
    gap: 5,
  },
  infoText: {
    fontSize: 12,
    color: "#666",
    fontWeight: "500",
    flex: 1,
  },
  divider: {
    height: 1,
    backgroundColor: "#e8eaf6",
    marginHorizontal: 14,
  },
  // Date Section

  dateInputSaved: {
    borderColor: "#2ECC71",
    backgroundColor: "#f1f8e9",
  },
  dateInputLeft: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
  },
  dateInputText: {
    fontSize: 13,
    fontWeight: "600",
    color: "#1a1a4e",
  },
  dateInputTextSaved: {
    color: "#2e7d32",
  },
  savedIcon: {
    width: 24,
    height: 24,
    borderRadius: 12,
    backgroundColor: "#e8f5e9",
    justifyContent: "center",
    alignItems: "center",
  },
  // Buttons

  saveButtonText: {
    color: "#fff",
    fontSize: 13,
    fontWeight: "700",
  },

  formButtonText: {
    color: "#fff",
    fontSize: 13,
    fontWeight: "700",
    flex: 1,
    textAlign: "center",
  },
  // Empty State
  emptyState: {
    alignItems: "center",
    justifyContent: "center",
    paddingVertical: 60,
  },
  emptyTitle: {
    fontSize: 16,
    fontWeight: "700",
    color: "#999",
    marginTop: 12,
  },
  emptySubtitle: {
    fontSize: 13,
    color: "#bbb",
    marginTop: 4,
  },
  // Pagination
  paginationWrapper: {
    backgroundColor: "#fff",
    borderTopWidth: 1,
    borderTopColor: "#e8eaf6",
  },
  paginationContainer: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    paddingVertical: 10,
    paddingHorizontal: 12,
    gap: 6,
  },
  pageButton: {
    width: 32,
    height: 32,
    borderRadius: 16,
    backgroundColor: "#1a1a4e",
    justifyContent: "center",
    alignItems: "center",
  },
  pageButtonDisabled: {
    backgroundColor: "#c5cae9",
  },
  pageNumbers: {
    flexDirection: "row",
    alignItems: "center",
    gap: 4,
  },
  pageNumberButton: {
    width: 32,
    height: 32,
    borderRadius: 16,
    backgroundColor: "#f0f2f5",
    justifyContent: "center",
    alignItems: "center",
  },
  pageNumberButtonActive: {
    backgroundColor: "#1a1a4e",
  },
  pageNumberText: {
    fontSize: 12,
    fontWeight: "700",
    color: "#666",
  },
  pageNumberTextActive: {
    color: "#fff",
  },
  pageEllipsis: {
    fontSize: 12,
    fontWeight: "700",
    color: "#999",
    paddingHorizontal: 2,
  },
  // Bottom Spacer
  bottomSpacer: {
    height: BOTTOM_NAV_HEIGHT,
    backgroundColor: "#f0f2f5",
  },




  detailRow: {
    flexDirection: "row",
    alignItems: "center",
    marginTop: 13,
    gap: 10,
  },

  detailIcon: {
    width: 34,
    height: 34,
    borderRadius: 9,
    backgroundColor: "#f0f1f8",
    justifyContent: "center",
    alignItems: "center",
  },

  detailContent: {
    flex: 1,
  },

  detailLabel: {
    fontSize: 10,
    color: "#9294a5",
    fontWeight: "600",
    marginBottom: 3,
  },

  detailValue: {
    fontSize: 13,
    color: "#25264f",
    fontWeight: "600",
    lineHeight: 19,
  },

  workerHighlight: {
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: "#edf4ff",
    borderWidth: 1,
    borderColor: "#d7e6ff",
    borderRadius: 12,
    padding: 13,
    marginTop: 16,
  },

  workerIcon: {
    width: 43,
    height: 43,
    borderRadius: 12,
    backgroundColor: "#1a1a4e",
    justifyContent: "center",
    alignItems: "center",
    marginRight: 12,
  },

  workerLabel: {
    fontSize: 9,
    fontWeight: "800",
    color: "#596b91",
    letterSpacing: 0.7,
  },

  workerCount: {
    fontSize: 25,
    fontWeight: "800",
    color: "#1a1a4e",
    marginTop: 2,
  },

  workerUnit: {
    fontSize: 12,
    color: "#1a1a4e",
    fontWeight: "700",
  },

  allFilter: {
    flexDirection: "row",
    alignItems: "center",
    gap: 5,
    paddingHorizontal: 11,
    paddingVertical: 7,
    borderRadius: 20,
    backgroundColor: "#EEF0F7",
    borderWidth: 1,
    borderColor: "#D5D9E8",
  },

  allFilterActive: {
    backgroundColor: "#1a1a4e",
    borderColor: "#1a1a4e",
  },

  allFilterText: {
    fontSize: 10,
    fontWeight: "700",
    color: "#1a1a4e",
  },



  extraFiltersRow: {
    flexDirection: "row",
    alignItems: "center",
    flexWrap: "nowrap",
    gap: 7,
    marginTop: 0,
  },


  complaintFilter: {
    flexDirection: "row",
    alignItems: "center",
    gap: 5,
    paddingHorizontal: 10,
    paddingVertical: 7,
    borderRadius: 20,
    backgroundColor: "#F0EDFF",
    borderWidth: 1,
    borderColor: "#D8D0FF",
  },


  complaintFilterActive: {
    backgroundColor: "#5B4BC4",
    borderColor: "#5B4BC4",
  },

  complaintFilterText: {
    fontSize: 11,
    fontWeight: "700",
    color: "#5B4BC4",
  },


  draftFilter: {
    flexDirection: "row",
    alignItems: "center",
    gap: 5,
    paddingHorizontal: 10,
    paddingVertical: 7,
    borderRadius: 20,
    backgroundColor: "#FFF4E5",
    borderWidth: 1,
    borderColor: "#FFD8A8",
  },

  draftFilterActive: {
    backgroundColor: "#D97706",
    borderColor: "#D97706",
  },

  draftFilterText: {
    fontSize: 11,
    fontWeight: "700",
    color: "#D97706",
  },

  filterActiveText: {
    color: "#FFFFFF",
  },
  applicationTypeRow: {
    flexDirection: "row",
    flexWrap: "wrap",
    alignItems: "center",
    gap: 8,
    marginBottom: 12,
  },

  draftBadge: {
    flexDirection: "row",
    alignItems: "center",
    gap: 5,
    backgroundColor: "#FEF3C7",
    borderColor: "#FCD34D",
    borderWidth: 1,
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: 20,
  },

  draftBadgeText: {
    color: "#B45309",
    fontSize: 11,
    fontWeight: "700",
  },

  complaintBadge: {
    flexDirection: "row",
    alignItems: "center",
    gap: 5,
    backgroundColor: "#FEE2E2",
    borderColor: "#FCA5A5",
    borderWidth: 1,
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: 20,
  },

  complaintBadgeText: {
    color: "#B91C1C",
    fontSize: 11,
    fontWeight: "700",
  },

});