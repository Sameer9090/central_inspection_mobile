import AsyncStorage from "@react-native-async-storage/async-storage";
import * as FileSystem from "expo-file-system/legacy";
import { router, useLocalSearchParams } from "expo-router";
import * as Sharing from "expo-sharing";
import { ArrowLeft, CheckCircle2, FileText } from "lucide-react-native";
import React, { useEffect, useMemo, useState } from "react";
import {
    ActivityIndicator,
    Alert,
    FlatList,
    ScrollView,
    StyleSheet,
    Text,
    TouchableOpacity,
    View
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";

import AppHeader from "../components/AppHeader";
import { API } from "../services/api";
import { getHistory } from "../services/historyService";

type AnyRecord = Record<string, any>;

type TimelineEvent = {
    id: string;
    category: "Application" | "Compliance";
    status: string;
    date: string;
    sortDate: number;
    actorName?: string;
    actorRole?: string;
    actorOffice?: string;
    remarks?: string;
    kind: "application" | "initiated" | "employer" | "official";
    payload?: AnyRecord;
    current?: boolean;
};
console.log('sadjghasdhj');

const safeObject = (value: any): AnyRecord =>
    value && typeof value === "object" && !Array.isArray(value) ? value : {};

const safeArray = (value: any): any[] => {
    if (Array.isArray(value)) return value;
    if (typeof value === "string") {
        try {
            const parsed = JSON.parse(value);
            return Array.isArray(parsed) ? parsed : [];
        } catch {
            return [];
        }
    }
    return [];
};

const parseDate = (value: any): number => {
    if (!value) return 0;
    const parsed = new Date(value).getTime();
    return Number.isFinite(parsed) ? parsed : 0;
};

const formatDate = (value: any): string => {
    if (!value) return "Date not available";
    const date = new Date(value);
    if (Number.isNaN(date.getTime())) return String(value);
    return date.toLocaleString("en-IN", {
        day: "2-digit",
        month: "short",
        year: "numeric",
        hour: "2-digit",
        minute: "2-digit",
        hour12: true,
    });
};

const titleCase = (value: string) =>
    value
        .replace(/_/g, " ")
        .toLowerCase()
        .replace(/\b\w/g, (letter) => letter.toUpperCase());

const displayName = (...parts: any[]) =>
    parts
        .filter((part) => typeof part === "string" && part.trim())
        .join(" ")
        .trim() || "Name not available";

function DocumentRow({
    label,
    path,
    onPress,
    loading = false,
}: {
    label: string;
    path?: string | null;
    onPress?: () => void;
    loading?: boolean;
}) {
    const available = typeof path === "string" && path.trim().length > 0;

    return (
        <View style={styles.documentRow}>
            <View style={styles.documentLabelWrap}>
                <FileText size={15} color="#64748B" />
                <Text style={styles.documentLabel}>{label}</Text>
            </View>
            {available && onPress ? (
                <TouchableOpacity
                    style={styles.viewReportButton}
                    onPress={onPress}
                    disabled={loading}
                    activeOpacity={0.75}
                >
                    {loading ? (
                        <ActivityIndicator size="small" color="#2563EB" />
                    ) : (
                        <Text style={styles.viewReportText}>View Report</Text>
                    )}
                </TouchableOpacity>
            ) : (
                <View style={styles.documentStatus}>
                    {available ? (
                        <>
                            <CheckCircle2 size={14} color="#16A34A" />
                            <Text style={styles.availableText}>Available</Text>
                        </>
                    ) : (
                        <Text style={styles.unavailableText}>Not available</Text>
                    )}
                </View>
            )}
        </View>
    );
}

function DirectionBox({ children }: { children: React.ReactNode }) {
    return (
        <View style={styles.directionBox}>
            <Text style={styles.directionText}>{children}</Text>
        </View>
    );
}

function InspectionReports({
    data,
    onOpenReport,
    downloadingType,
}: {
    data: AnyRecord;
    onOpenReport: (type: "ase" | "contract" | "minimumwage" | 'combined') => void;
    downloadingType: string | null;
}) {
    const sections = [
        { key: "ase", title: "ASE Inspection" },
        { key: "contract", title: "Contract Labour Inspection" },
        { key: "minimumwage", title: "Minimum Wages Inspection" },
        { key: "combined", title: "Combined (10 and above Employees) Inspection" },
    ];

    return (
        <View style={styles.detailPanel}>
            <Text style={styles.panelTitle}>Inspection Reports & Official Directions</Text>
            {sections.map((section) => {
                const item = safeObject(data[section.key]);
                const directions = safeArray(item.directions);
                return (
                    <View key={section.key} style={styles.subPanel}>
                        <Text style={styles.subPanelTitle}>{section.title}</Text>
                        <DocumentRow
                            label="Inspection Report"
                            path={item.inspection_report}
                            onPress={() =>
                                onOpenReport(section.key as "ase" | "contract" | "minimumwage"| "combined")
                            }
                            loading={downloadingType === section.key}
                        />
                        {directions.length > 0 && (
                            <>
                                <Text style={styles.smallHeading}>Official Directions</Text>
                                {directions.map((direction, index) => (
                                    <DirectionBox key={`${section.key}-${index}`}>
                                        {`${index + 1}. ${String(direction)}`}
                                    </DirectionBox>
                                ))}
                            </>
                        )}
                        {!!item.remark && (
                            <InfoLine label="Official Remarks" value={item.remark} />
                        )}
                    </View>
                );
            })}
        </View>
    );
}

function InfoLine({ label, value }: { label: string; value: any }) {
    if (value === null || value === undefined || value === "") return null;
    return (
        <View style={styles.infoLine}>
            <Text style={styles.infoLabel}>{label}:</Text>
            <Text style={styles.infoValue}>{String(value)}</Text>
        </View>
    );
}

function EmployerSubmission({ entry }: { entry: AnyRecord }) {
    const sections = Object.entries(safeObject(entry)).filter(
        ([key, value]) => key !== "submitted_at" && Array.isArray(value)
    );

    return (
        <View style={styles.detailPanel}>
            <Text style={styles.panelTitle}>Latest Employer Compliance Submission</Text>
            {sections.length === 0 ? (
                <Text style={styles.mutedText}>No employer response details available.</Text>
            ) : (
                sections.map(([key, rows]) => (
                    <View key={key} style={styles.subPanel}>
                        <Text style={styles.subPanelTitle}>{titleCase(key)}</Text>
                        {(rows as any[]).map((row, index) => (
                            <View key={`${key}-${index}`}>
                                <DocumentRow label="Employer Document" path={row.document} />
                                <InfoLine label="Resolved" value={row.resolved} />
                                <DirectionBox>
                                    <Text style={styles.directionStrong}>Employer Response to Direction: </Text>
                                    {row.direction || row.remark || "—"}
                                </DirectionBox>
                                <InfoLine label="Previous Official Opinion" value={row.prev_official_opinion ? titleCase(row.prev_official_opinion) : null} />
                                <InfoLine label="Previous Official Remarks" value={row.prev_official_remarks} />
                            </View>
                        ))}
                    </View>
                ))
            )}
            <Text style={styles.submittedAt}>
                Submitted: {formatDate(entry.submitted_at)}
            </Text>
        </View>
    );
}

function OfficialReview({ entry }: { entry: AnyRecord }) {
    const sections = Object.entries(safeObject(entry)).filter(
        ([key, value]) => key !== "submitted_at" && Array.isArray(value)
    );

    return (
        <View style={styles.detailPanel}>
            <Text style={styles.panelTitle}>Updated Official Compliance Review</Text>
            {sections.length === 0 ? (
                <Text style={styles.mutedText}>No official review details available.</Text>
            ) : (
                sections.map(([key, rows]) => (
                    <View key={key} style={styles.subPanel}>
                        <Text style={styles.subPanelTitle}>{titleCase(key)}</Text>
                        {(rows as any[]).map((row, index) => (
                            <View key={`${key}-${index}`}>
                                <DocumentRow label="Submitted Document" path={row.document} />
                                <DirectionBox>
                                    <Text style={styles.directionStrong}>Resolved: </Text>
                                    {row.resolved || "—"}
                                </DirectionBox>
                                <DirectionBox>
                                    <Text style={styles.directionStrong}>Employer Response: </Text>
                                    {row.direction || "—"}
                                </DirectionBox>
                                <DirectionBox>
                                    <Text style={styles.directionStrong}>Official Opinion: </Text>
                                    {row.official_opinion ? titleCase(row.official_opinion) : "—"}
                                </DirectionBox>
                                <DirectionBox>
                                    <Text style={styles.directionStrong}>Official Remarks: </Text>
                                    {row.remark || "—"}
                                </DirectionBox>
                            </View>
                        ))}
                    </View>
                ))
            )}
            <Text style={styles.submittedAt}>
                Submitted: {formatDate(entry.submitted_at)}
            </Text>
        </View>
    );
}

export default function TrackHistoryScreen() {
    const params = useLocalSearchParams<{ applRefNo?: string | string[] }>();
    const applRefNo = Array.isArray(params.applRefNo)
        ? params.applRefNo[0]
        : params.applRefNo || "";

    const [loading, setLoading] = useState(true);
    const [history, setHistory] = useState<AnyRecord[]>([]);
    const [complianceData, setComplianceData] = useState<AnyRecord>({});
    const [officer, setOfficer] = useState<AnyRecord>({});
    const [showCauseHistory, setShowCauseHistory] = useState<AnyRecord | null>(null);
    const [showCauseVisible, setShowCauseVisible] = useState(false);
    const [reInitiated, setReInitiated] = useState(false);
    const [downloadingType, setDownloadingType] = useState<string | null>(null);

    // Download the same generated PDF served by the existing Laravel export route.
    const openInspectionReport = async (
        type: "ase" | "contract" | "minimumwage"|"combined"
    ) => {
        if (!applRefNo || downloadingType) return;

        try {
            setDownloadingType(type);

            const token = await AsyncStorage.getItem("token");
            if (!token) {
                Alert.alert("Session expired", "Please log in again to view this report.");
                router.replace("/login");
                return;
            }

            const baseUrl = String(API.defaults.baseURL || "").replace(/\/$/, "");
            if (!baseUrl) {
                throw new Error("API base URL is not configured.");
            }

            const encodedRef = encodeURIComponent(applRefNo);
            const url = `${baseUrl}/pdf/export/${type}/${encodedRef}`;
            const safeRef = applRefNo.replace(/[^a-zA-Z0-9_-]/g, "_");
            const directory = FileSystem.cacheDirectory || FileSystem.documentDirectory;

            if (!directory) {
                throw new Error("A local folder is not available for the PDF.");
            }

            const localUri = `${directory}Inspection_Report_${type}_${safeRef}.pdf`;
            const download = await FileSystem.downloadAsync(url, localUri, {
                headers: {
                    Authorization: `Bearer ${token}`,
                    Accept: "application/pdf, application/json",
                },
            });

            if (download.status < 200 || download.status >= 300) {
                try {
                    await FileSystem.deleteAsync(download.uri, { idempotent: true });
                } catch {}

                if (download.status === 401 || download.status === 403) {
                    throw new Error("You are not authorized to view this inspection report.");
                }
                if (download.status === 404) {
                    throw new Error("The inspection report was not found for this application.");
                }
                throw new Error(`The report could not be downloaded (HTTP ${download.status}).`);
            }

            const fileInfo = await FileSystem.getInfoAsync(download.uri);
            if (!fileInfo.exists || (fileInfo.size ?? 0) < 100) {
                throw new Error("The server did not return a valid PDF file.");
            }

            if (!(await Sharing.isAvailableAsync())) {
                Alert.alert("Report downloaded", `PDF saved at: ${download.uri}`);
                return;
            }

            await Sharing.shareAsync(download.uri, {
                mimeType: "application/pdf",
                UTI: "com.adobe.pdf",
                dialogTitle: "View Inspection Report",
            });
        } catch (error: any) {
            console.log("Inspection report download error:", error?.response?.data || error?.message || error);
            Alert.alert(
                "Unable to open report",
                error?.message || "Please try again."
            );
        } finally {
            setDownloadingType(null);
        }
    };

    useEffect(() => {
        let active = true;
        const loadHistory = async () => {
            try {
                setLoading(true);
                const response = await getHistory(applRefNo);
                console.log("Track history response:", JSON.stringify(response, null, 2));
                if (!active) return;
                setHistory(safeArray(response?.history));
                setComplianceData(safeObject(response?.complianceData));
                setOfficer(safeObject(response?.officer));
                setShowCauseHistory(response?.showCauseHistory || null);
                setShowCauseVisible(Boolean(response?.showCauseVisible));
                setReInitiated(Boolean(response?.reInitiated));
            } catch (error: any) {
                console.log("Track history error:", error?.response?.data || error);
                if (active) {
                    Alert.alert(
                        "Unable to load history",
                        error?.response?.data?.message || "Please try again."
                    );
                }
            } finally {
                if (active) setLoading(false);
            }
        };
        if (applRefNo) loadHistory();
        else setLoading(false);
        return () => {
            active = false;
        };
    }, [applRefNo]);

    const officialEntries = useMemo(
        () => safeArray(complianceData.official_compliance_data),
        [complianceData]
    );
    const employerEntries = useMemo(
        () => safeArray(complianceData.employer_compliance_data),
        [complianceData]
    );

    const timelineEvents = useMemo<TimelineEvent[]>(() => {
        const events: TimelineEvent[] = history.map((item, index) => ({
            id: `history-${item.id ?? index}`,
            category: "Application",
            status: item.status || "Application Update",
            date: item.date || "",
            sortDate: parseDate(item.created_at || item.date),
            actorName:  item.receiverName || item.senderName,
            actorRole:   item.receiverRole || item.senderRole|| "Officer",
            actorOffice:   item.receiverOffice || item.senderOffice,
            remarks: item.remarks,
            kind: "application",
            payload: item,
        }));

        if (complianceData.created_at) {
            events.push({
                id: "compliance-initiated",
                category: "Compliance",
                status: "Compliance Initiated",
                date: formatDate(complianceData.created_at),
                sortDate: parseDate(complianceData.created_at),
                actorName: displayName(officer.firstname, officer.lastname),
                actorRole: "Officer",
                actorOffice: officer.office_name,
                kind: "initiated",
            });
        }

        employerEntries.forEach((entry, index) => {
            events.push({
                id: `employer-${index}`,
                category: "Compliance",
                status: "Compliance Response Submitted",
                date: formatDate(entry.submitted_at),
                sortDate: parseDate(entry.submitted_at) || index,
                actorName: displayName(complianceData.employer_firstname, complianceData.employer_lastname),
                actorRole: "Employer",
                kind: "employer",
                payload: entry,
            });
        });

        // The first official record contains the inspection reports/directions.
        // Subsequent records represent an official review of employer responses.
        officialEntries.forEach((entry, index) => {
            if (index === 0) {
                events.push({
                    id: "official-inspection-reports",
                    category: "Compliance",
                    status: "Inspection Reports & Official Directions",
                    date: formatDate(complianceData.created_at),
                    sortDate: parseDate(complianceData.created_at) + 1,
                    actorName: displayName(officer.firstname, officer.lastname),
                    actorRole: "Officer",
                    actorOffice: officer.office_name,
                    kind: "initiated",
                    payload: entry,
                });
            } else {
                events.push({
                    id: `official-${index}`,
                    category: "Compliance",
                    status: "Compliance Reinitiated",
                    date: formatDate(entry.submitted_at),
                    sortDate: parseDate(entry.submitted_at) || index,
                    actorName: displayName(officer.firstname, officer.lastname),
                    actorRole: "Officer",
                    actorOffice: officer.office_name,
                    kind: "official",
                    payload: entry,
                });
            }
        });

        events.sort((a, b) => a.sortDate - b.sortDate);
        if (events.length) events[events.length - 1].current = true;
        return events;
    }, [history, complianceData, officer, officialEntries, employerEntries]);

    if (loading) {
        return (
            <>
                <AppHeader />
                <SafeAreaView style={styles.loader}>
                    <ActivityIndicator size="large" color="#2563EB" />
                    <Text style={styles.mutedText}>Loading application history...</Text>
                </SafeAreaView>
            </>
        );
    }

    const latestEmployerEntry = employerEntries.length
        ? employerEntries[employerEntries.length - 1]
        : null;
    const latestOfficialEntry = officialEntries.length
        ? officialEntries[officialEntries.length - 1]
        : null;

    return (
        <>
            <AppHeader />
            <SafeAreaView style={styles.container}>
                <View style={styles.header}>
                    <TouchableOpacity onPress={() => router.back()} style={styles.backButton}>
                        <ArrowLeft size={20} color="#2563EB" />
                    </TouchableOpacity>
                    <View style={{ flex: 1 }}>
                        <Text style={styles.headerTitle}>Application History</Text>
                        <Text style={styles.refNo}>{applRefNo}</Text>
                    </View>
                    <View style={styles.activeBadge}>
                        <Text style={styles.activeBadgeText}>Active Case</Text>
                    </View>
                </View>

                <ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={styles.scrollContent}>
                    <View style={styles.locationHeader}>
                        <Text style={styles.locationHeaderText}>
                            {history[0]?.submissionLocation || "Submission location unavailable"}
                        </Text>
                        <Text style={styles.complianceStatus}>
                            {complianceData.compliance_status
                                ? titleCase(complianceData.compliance_status)
                                : "Application Timeline"}
                        </Text>
                    </View>

                    {timelineEvents.length === 0 ? (
                        <View style={styles.emptyCard}>
                            <Text style={styles.mutedText}>No application history is available.</Text>
                        </View>
                    ) : (
                        <FlatList
                            data={timelineEvents}
                            scrollEnabled={false}
                            keyExtractor={(item) => item.id}
                            renderItem={({ item, index }) => (
                                <View style={styles.timelineRow}>
                                    <View style={styles.timelineRail}>
                                        <View style={[styles.timelineCircle, item.current && styles.currentCircle]}>
                                            {item.current ? <CheckCircle2 size={15} color="#2563EB" /> : null}
                                        </View>
                                        {index !== timelineEvents.length - 1 && <View style={styles.timelineLine} />}
                                    </View>
                                    <View style={[styles.eventCard, item.current && styles.currentEventCard]}>
                                        <View style={styles.eventTop}>
                                            <View style={styles.eventTitleWrap}>
                                                <Text style={styles.stepText}>STEP {index + 1}</Text>
                                                <Text style={styles.categoryPill}>{item.category}</Text>
                                                <Text style={styles.statusPill}>{item.status}</Text>
                                                {item.current && <Text style={styles.currentPill}>● Current</Text>}
                                            </View>
                                            <Text style={styles.eventDate}>{item.date}</Text>
                                        </View>

                                        <View style={styles.actorBox}>
                                            <Text style={styles.actionLabel}>
                                                {item.kind === "application" ? "RECEIVER / ACTION BY" : "ACTION BY"}
                                            </Text>
                                            <Text style={styles.actorName}>{item.actorName || "Officer details unavailable"}</Text>
                                            <Text style={styles.actorMeta}>{item.actorRole || ""}</Text>
                                            {!!item.actorOffice && <Text style={styles.actorMeta}>{item.actorOffice}</Text>}
                                        </View>

                                        {!!item.remarks && (
                                            <View style={styles.remarksBox}>
                                                <Text style={styles.smallHeading}>Remarks</Text>
                                                <Text style={styles.infoValue}>{item.remarks}</Text>
                                            </View>
                                        )}

                                        {item.kind === "initiated" && item.payload && (
                                            <InspectionReports
                                                data={item.payload}
                                                onOpenReport={openInspectionReport}
                                                downloadingType={downloadingType}
                                            />
                                        )}
                                        {item.kind === "employer" && (
                                            <EmployerSubmission entry={safeObject(item.payload)} />
                                        )}
                                        {item.kind === "official" && (
                                            <OfficialReview entry={safeObject(item.payload)} />
                                        )}
                                    </View>
                                </View>
                            )}
                        />
                    )}

                    {latestEmployerEntry && latestOfficialEntry && (
                        <View style={styles.currentSummary}>
                            <Text style={styles.panelTitle}>Current Compliance Position</Text>
                            <Text style={styles.infoValue}>
                                {reInitiated
                                    ? "The compliance process has been reinitiated."
                                    : "Latest employer and official compliance records are shown in the timeline."}
                            </Text>
                            <InfoLine label="Compliance Status" value={complianceData.compliance_status ? titleCase(complianceData.compliance_status) : null} />
                            <InfoLine label="Officer" value={displayName(officer.firstname, officer.lastname)} />
                        </View>
                    )}

                    {showCauseVisible && showCauseHistory && (
                        <View style={styles.detailPanel}>
                            <Text style={styles.panelTitle}>Show Cause Notice History</Text>
                            <InfoLine label="Status" value={showCauseHistory.new_status ? titleCase(showCauseHistory.new_status) : null} />
                            <InfoLine label="Date" value={formatDate(showCauseHistory.created_at)} />
                            <InfoLine label="Remarks" value={showCauseHistory.remarks} />
                        </View>
                    )}
                </ScrollView>
            </SafeAreaView>
        </>
    );
}

const styles = StyleSheet.create({
    container: { flex: 1, backgroundColor: "#F3F6FB" },
    loader: { flex: 1, justifyContent: "center", alignItems: "center", gap: 12, backgroundColor: "#F3F6FB" },
    header: { flexDirection: "row", alignItems: "center", padding: 14, backgroundColor: "#FFFFFF", marginHorizontal: 12, marginTop: 10, marginBottom: 8, borderRadius: 12, elevation: 2 },
    backButton: { width: 40, height: 40, borderRadius: 20, backgroundColor: "#EFF6FF", justifyContent: "center", alignItems: "center", marginRight: 10 },
    headerTitle: { fontSize: 18, fontWeight: "800", color: "#1E293B" },
    refNo: { color: "#475569", fontSize: 12, marginTop: 3, fontWeight: "600" },
    activeBadge: { backgroundColor: "#DCFCE7", borderRadius: 20, paddingHorizontal: 10, paddingVertical: 6 },
    activeBadgeText: { color: "#15803D", fontSize: 10, fontWeight: "800" },
    scrollContent: { paddingHorizontal: 12, paddingBottom: 30 },
    locationHeader: { backgroundColor: "#FFFFFF", borderRadius: 12, padding: 13, marginBottom: 18, flexDirection: "row", justifyContent: "space-between", alignItems: "center", flexWrap: "wrap", gap: 8 },
    locationHeaderText: { color: "#64748B", fontSize: 11, flex: 1 },
    complianceStatus: { color: "#15803D", fontSize: 10, fontWeight: "700" },
    timelineRow: { flexDirection: "row", alignItems: "stretch" },
    timelineRail: { width: 28, alignItems: "center" },
    timelineCircle: { width: 22, height: 22, borderRadius: 11, borderWidth: 2, borderColor: "#34D399", backgroundColor: "#ECFDF5", alignItems: "center", justifyContent: "center", zIndex: 1 },
    currentCircle: { borderColor: "#60A5FA", backgroundColor: "#EFF6FF" },
    timelineLine: { width: 2, flex: 1, minHeight: 24, backgroundColor: "#D8E1ED" },
    eventCard: { flex: 1, backgroundColor: "#FFFFFF", borderRadius: 12, marginBottom: 16, padding: 12, borderWidth: 1, borderColor: "#E5EAF2", elevation: 1 },
    currentEventCard: { borderColor: "#93C5FD", backgroundColor: "#FBFDFF" },
    eventTop: { flexDirection: "row", justifyContent: "space-between", alignItems: "flex-start", flexWrap: "wrap", gap: 8, marginBottom: 12 },
    eventTitleWrap: { flexDirection: "row", alignItems: "center", flexWrap: "wrap", gap: 5, flex: 1 },
    stepText: { color: "#94A3B8", fontSize: 9, fontWeight: "800" },
    categoryPill: { color: "#2563EB", backgroundColor: "#EFF6FF", paddingHorizontal: 7, paddingVertical: 4, borderRadius: 12, fontSize: 9, fontWeight: "700" },
    statusPill: { color: "#334155", backgroundColor: "#F1F5F9", paddingHorizontal: 7, paddingVertical: 4, borderRadius: 12, fontSize: 9, fontWeight: "700" },
    currentPill: { color: "#15803D", backgroundColor: "#DCFCE7", paddingHorizontal: 7, paddingVertical: 4, borderRadius: 12, fontSize: 9, fontWeight: "800" },
    eventDate: { color: "#94A3B8", fontSize: 9 },
    actorBox: { backgroundColor: "#F8FAFC", borderRadius: 9, padding: 11, marginBottom: 10 },
    actionLabel: { color: "#94A3B8", fontSize: 9, fontWeight: "800", marginBottom: 6 },
    actorName: { color: "#1E293B", fontSize: 13, fontWeight: "800" },
    actorMeta: { color: "#64748B", fontSize: 10, marginTop: 3 },
    remarksBox: { backgroundColor: "#F8FAFC", borderRadius: 8, padding: 10, marginBottom: 10 },
    detailPanel: { borderWidth: 1, borderColor: "#DBEAFE", backgroundColor: "#F8FAFF", borderRadius: 9, padding: 10, marginTop: 4, marginBottom: 4 },
    panelTitle: { color: "#1E293B", fontSize: 12, fontWeight: "800", marginBottom: 10 },
    subPanel: { backgroundColor: "#FFFFFF", borderRadius: 8, padding: 9, marginBottom: 8, borderWidth: 1, borderColor: "#EDF2F7" },
    subPanelTitle: { color: "#2563EB", fontSize: 11, fontWeight: "800", marginBottom: 8 },
    documentRow: { backgroundColor: "#F8FAFC", borderRadius: 6, padding: 9, flexDirection: "row", alignItems: "center", justifyContent: "space-between", marginBottom: 7, gap: 8 },
    documentLabelWrap: { flexDirection: "row", alignItems: "center", gap: 6, flex: 1 },
    documentLabel: { color: "#475569", fontSize: 10, flexShrink: 1 },
    documentStatus: { flexDirection: "row", alignItems: "center", gap: 4 },
    viewReportButton: { paddingVertical: 5, paddingHorizontal: 8, borderRadius: 6, backgroundColor: "#EFF6FF" },
    viewReportText: { color: "#2563EB", fontSize: 10, fontWeight: "800" },
    availableText: { color: "#15803D", fontSize: 9, fontWeight: "700" },
    unavailableText: { color: "#94A3B8", fontSize: 9 },
    smallHeading: { color: "#64748B", fontSize: 10, fontWeight: "800", marginTop: 5, marginBottom: 5 },
    directionBox: { backgroundColor: "#FFFBEB", borderColor: "#FDE68A", borderWidth: 1, borderRadius: 6, padding: 8, marginTop: 5 },
    directionText: { color: "#92400E", fontSize: 10 },
    directionStrong: { fontWeight: "800", color: "#92400E" },
    infoLine: { flexDirection: "row", flexWrap: "wrap", marginTop: 6, gap: 4 },
    infoLabel: { color: "#64748B", fontSize: 10, fontWeight: "700" },
    infoValue: { color: "#334155", fontSize: 11, flexShrink: 1 },
    submittedAt: { color: "#94A3B8", fontSize: 9, marginTop: 5 },
    mutedText: { color: "#64748B", fontSize: 12 },
    emptyCard: { backgroundColor: "#FFFFFF", borderRadius: 10, padding: 20, alignItems: "center" },
    currentSummary: { backgroundColor: "#EFF6FF", borderColor: "#BFDBFE", borderWidth: 1, borderRadius: 10, padding: 12, marginBottom: 14 },
});
