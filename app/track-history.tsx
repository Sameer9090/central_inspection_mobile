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
    kind: "application" | "initiated" | "employer" | "official" | "notice" | "showCauseReply" | "officialCompounding" | "compoundingAccepted" | "finalCompounding" | "adjudicationInitiated" | "finalAdjudication" | "prosecutionApproved" | "prosecutionComplete";
    payload?: AnyRecord;
    current?: boolean;
};

const safeObject = (value: any): AnyRecord => {
    if (value && typeof value === "object" && !Array.isArray(value)) return value;
    if (typeof value === "string") {
        try {
            const parsed = JSON.parse(value);
            return parsed && typeof parsed === "object" && !Array.isArray(parsed) ? parsed : {};
        } catch {
            return {};
        }
    }
    return {};
};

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
                            <Text style={styles.availableText}>{onPress ? "Uploaded" : "Path recorded"}</Text>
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
                                onOpenReport(section.key as "ase" | "contract" | "minimumwage" | "combined")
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

function EmployerSubmission({
    entry,
    onOpenDocument,
    downloadingDocument,
}: {
    entry: AnyRecord;
    onOpenDocument: (path: string) => void;
    downloadingDocument: string | null;
}) {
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
                                <DocumentRow
                                    label="Employer Document"
                                    path={row.document}
                                    onPress={row.document ? () => onOpenDocument(row.document) : undefined}
                                    loading={downloadingDocument === row.document}
                                />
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

function OfficialReview({
    entry,
    onOpenDocument,
    downloadingDocument,
}: {
    entry: AnyRecord;
    onOpenDocument: (path: string) => void;
    downloadingDocument: string | null;
}) {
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
                                <DocumentRow
                                    label="Submitted Document"
                                    path={row.document}
                                    onPress={row.document ? () => onOpenDocument(row.document) : undefined}
                                    loading={downloadingDocument === row.document}
                                />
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
    const [compoundingData, setCompoundingData] = useState<AnyRecord>({});
    const [adjudicationSignedRequestPath, setAdjudicationSignedRequestPath] = useState<string | null>(null);
    const [prosecutionAppSignedPath, setProsecutionAppSignedPath] = useState<string | null>(null);
    const [prosecutionReportsData, setProsecutionReportsData] = useState<AnyRecord[]>([]);
    const [officer, setOfficer] = useState<AnyRecord>({});
    const [showCauseHistory, setShowCauseHistory] = useState<AnyRecord | null>(null);
    const [showCauseVisible, setShowCauseVisible] = useState(false);
    const [reInitiated, setReInitiated] = useState(false);
    const [downloadingType, setDownloadingType] = useState<string | null>(null);
    const [downloadingDocument, setDownloadingDocument] = useState<string | null>(null);

    // Download the same generated PDF served by the existing Laravel export route.
    const openInspectionReport = async (
        type: "ase" | "contract" | "minimumwage" | "combined"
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
                } catch { }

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

    // Download an employer/official compliance document through the
    // application-authorized Laravel endpoint.
    const openComplianceDocument = async (path: string) => {
        if (!applRefNo || !path || downloadingDocument) return;

        try {
            setDownloadingDocument(path);

            const token = await AsyncStorage.getItem("token");
            if (!token) {
                Alert.alert("Session expired", "Please log in again to view this document.");
                router.replace("/login");
                return;
            }

            const baseUrl = String(API.defaults.baseURL || "").replace(/\/$/, "");
            if (!baseUrl) throw new Error("API base URL is not configured.");

            const url = `${baseUrl}/track/documents/compliance/${encodeURIComponent(applRefNo)}?path=${encodeURIComponent(path)}`;
            const directory = FileSystem.cacheDirectory || FileSystem.documentDirectory;
            if (!directory) throw new Error("A local folder is not available for this document.");

            const safeName = path.split("/").pop()?.replace(/[^a-zA-Z0-9._-]/g, "_") || "Compliance_Document.pdf";
            const localUri = `${directory}${Date.now()}_${safeName}`;

            const download = await FileSystem.downloadAsync(url, localUri, {
                headers: {
                    Authorization: `Bearer ${token}`,
                    Accept: "application/pdf,application/octet-stream,application/json",
                },
            });

            if (download.status < 200 || download.status >= 300) {
                try { await FileSystem.deleteAsync(download.uri, { idempotent: true }); } catch { }
                if (download.status === 401) throw new Error("Your session has expired. Please log in again.");
                if (download.status === 403) throw new Error("You are not authorized to access this document.");
                if (download.status === 404) throw new Error("This uploaded document is not present on the server.");
                throw new Error(`Document could not be downloaded (HTTP ${download.status}).`);
            }

            const info = await FileSystem.getInfoAsync(download.uri);
            if (!info.exists || (info.size ?? 0) < 1) {
                throw new Error("The server returned an empty document.");
            }

            const mimeType = download.headers?.["Content-Type"] || "application/pdf";
            if (!(await Sharing.isAvailableAsync())) {
                Alert.alert("Document downloaded", `Saved at: ${download.uri}`);
                return;
            }

            await Sharing.shareAsync(download.uri, {
                mimeType,
                dialogTitle: "View Uploaded Document",
            });
        } catch (error: any) {
            console.log("Compliance document download error:", error?.message || error);
            Alert.alert("Unable to open document", error?.message || "Please try again.");
        } finally {
            setDownloadingDocument(null);
        }
    };


    // Show Cause PDFs are stored on Laravel's PUBLIC disk and must use
    // the dedicated authenticated Show Cause endpoint (not the regular
    // compliance-document endpoint, which checks the PRIVATE disk).
    const openShowCauseDocument = async (path: string) => {
        if (!applRefNo || !path || downloadingDocument) return;

        try {
            setDownloadingDocument(path);

            const token = await AsyncStorage.getItem("token");
            if (!token) {
                Alert.alert("Session expired", "Please log in again to view this document.");
                router.replace("/login");
                return;
            }

            const rawBaseUrl = String(API.defaults.baseURL || "");
            const baseUrl = rawBaseUrl.endsWith("/") ? rawBaseUrl.slice(0, -1) : rawBaseUrl;
            if (!baseUrl) throw new Error("API base URL is not configured.");

            const url = `${baseUrl}/track/documents/show-cause/${encodeURIComponent(applRefNo)}?path=${encodeURIComponent(path)}`;
            const directory = FileSystem.cacheDirectory || FileSystem.documentDirectory;
            if (!directory) throw new Error("A local folder is not available for this document.");

            const safeName = path.split("/").pop()?.replace(/[^a-zA-Z0-9._-]/g, "_") || "Show_Cause_Document.pdf";
            const localUri = `${directory}${Date.now()}_${safeName}`;

            const download = await FileSystem.downloadAsync(url, localUri, {
                headers: {
                    Authorization: `Bearer ${token}`,
                    Accept: "application/pdf,application/octet-stream,application/json",
                },
            });

            if (download.status < 200 || download.status >= 300) {
                try { await FileSystem.deleteAsync(download.uri, { idempotent: true }); } catch { }
                if (download.status === 401) throw new Error("Your session has expired. Please log in again.");
                if (download.status === 403) throw new Error("You are not authorized to access this Show Cause document.");
                if (download.status === 404) throw new Error("The Show Cause PDF was not found. Check its saved path and public storage location.");
                throw new Error(`Show Cause document could not be downloaded (HTTP ${download.status}).`);
            }

            const info = await FileSystem.getInfoAsync(download.uri);
            if (!info.exists || (info.size ?? 0) < 1) {
                throw new Error("The server returned an empty document.");
            }

            const mimeType = download.headers?.["Content-Type"] || "application/pdf";
            if (!(await Sharing.isAvailableAsync())) {
                Alert.alert("Document downloaded", `Saved at: ${download.uri}`);
                return;
            }

            await Sharing.shareAsync(download.uri, {
                mimeType,
                dialogTitle: "View Show Cause Document",
            });
        } catch (error: any) {
            console.log("Show Cause document download error:", error?.message || error);
            Alert.alert("Unable to open Show Cause document", error?.message || "Please try again.");
        } finally {
            setDownloadingDocument(null);
        }
    };

    // Prosecution documents are resolved and authorized by the Laravel API.
    const openProsecutionDocument = async (path: string) => {
        if (!applRefNo || !path || downloadingDocument) return;

        try {
            setDownloadingDocument(path);
            const token = await AsyncStorage.getItem("token");
            if (!token) {
                Alert.alert("Session expired", "Please log in again to view this document.");
                router.replace("/login");
                return;
            }

            const rawBaseUrl = String(API.defaults.baseURL || "");
            const baseUrl = rawBaseUrl.endsWith("/") ? rawBaseUrl.slice(0, -1) : rawBaseUrl;
            if (!baseUrl) throw new Error("API base URL is not configured.");

            const url = `${baseUrl}/track/documents/prosecution/${encodeURIComponent(applRefNo)}?path=${encodeURIComponent(path)}`;
            const directory = FileSystem.cacheDirectory || FileSystem.documentDirectory;
            if (!directory) throw new Error("A local folder is not available for this document.");

            const safeName = path.split("/").pop()?.replace(/[^a-zA-Z0-9._-]/g, "_") || "Prosecution_Document.pdf";
            const localUri = `${directory}${Date.now()}_${safeName}`;
            const download = await FileSystem.downloadAsync(url, localUri, {
                headers: {
                    Authorization: `Bearer ${token}`,
                    Accept: "application/pdf,application/octet-stream,application/json",
                },
            });

            if (download.status < 200 || download.status >= 300) {
                try { await FileSystem.deleteAsync(download.uri, { idempotent: true }); } catch { }
                if (download.status === 401) throw new Error("Your session has expired. Please log in again.");
                if (download.status === 403) throw new Error("You are not authorized to access this prosecution document.");
                if (download.status === 404) throw new Error("The prosecution document was not found on the server.");
                throw new Error(`Prosecution document could not be downloaded (HTTP ${download.status}).`);
            }

            const info = await FileSystem.getInfoAsync(download.uri);
            if (!info.exists || (info.size ?? 0) < 1) throw new Error("The server returned an empty document.");
            if (!(await Sharing.isAvailableAsync())) {
                Alert.alert("Document downloaded", `Saved at: ${download.uri}`);
                return;
            }
            await Sharing.shareAsync(download.uri, {
                mimeType: download.headers?.["Content-Type"] || "application/pdf",
                dialogTitle: "View Prosecution Document",
            });
        } catch (error: any) {
            console.log("Prosecution document download error:", error?.message || error);
            Alert.alert("Unable to open prosecution document", error?.message || "Please try again.");
        } finally {
            setDownloadingDocument(null);
        }
    };

    // Download the adjudication request document through an application-authorized API endpoint.
    const openAdjudicationDocument = async () => {
        if (!applRefNo || downloadingDocument) return;

        try {
            setDownloadingDocument("adjudication-request");

            const token = await AsyncStorage.getItem("token");
            if (!token) {
                Alert.alert("Session expired", "Please log in again to view this document.");
                router.replace("/login");
                return;
            }

            const baseUrl = String(API.defaults.baseURL || "").replace(/\/$/, "");
            if (!baseUrl) throw new Error("API base URL is not configured.");

            const url = `${baseUrl}/track/documents/adjudication/${encodeURIComponent(applRefNo)}`;
            const directory = FileSystem.cacheDirectory || FileSystem.documentDirectory;
            if (!directory) throw new Error("A local folder is not available for this document.");

            const localUri = `${directory}Adjudication_Request_${Date.now()}.pdf`;
            const download = await FileSystem.downloadAsync(url, localUri, {
                headers: {
                    Authorization: `Bearer ${token}`,
                    Accept: "application/pdf,application/octet-stream,application/json",
                },
            });

            if (download.status < 200 || download.status >= 300) {
                try { await FileSystem.deleteAsync(download.uri, { idempotent: true }); } catch { }
                if (download.status === 401) throw new Error("Your session has expired. Please log in again.");
                if (download.status === 403) throw new Error("You are not authorized to access this document.");
                if (download.status === 404) throw new Error("The adjudication request document was not found.");
                throw new Error(`Document could not be downloaded (HTTP ${download.status}).`);
            }

            const info = await FileSystem.getInfoAsync(download.uri);
            if (!info.exists || (info.size ?? 0) < 1) throw new Error("The server returned an empty document.");

            if (!(await Sharing.isAvailableAsync())) {
                Alert.alert("Document downloaded", `Saved at: ${download.uri}`);
                return;
            }

            await Sharing.shareAsync(download.uri, {
                mimeType: download.headers?.["Content-Type"] || "application/pdf",
                dialogTitle: "View Adjudication Request",
            });
        } catch (error: any) {
            console.log("Adjudication request document error:", error?.message || error);
            Alert.alert("Unable to open document", error?.message || "Please try again.");
        } finally {
            setDownloadingDocument(null);
        }
    };

    // Final compounding files are stored on Laravel's public disk.
    // The API endpoint resolves the path from CompoundingData after authorization.
    const openCompoundingDocument = async () => {
        if (!applRefNo || downloadingDocument) return;

        try {
            setDownloadingDocument("final-compounding");

            const token = await AsyncStorage.getItem("token");
            if (!token) {
                Alert.alert("Session expired", "Please log in again to view this document.");
                router.replace("/login");
                return;
            }

            const baseUrl = String(API.defaults.baseURL || "").replace(/\/$/, "");
            if (!baseUrl) throw new Error("API base URL is not configured.");

            const url = `${baseUrl}/track/documents/compounding/${encodeURIComponent(applRefNo)}`;
            const directory = FileSystem.cacheDirectory || FileSystem.documentDirectory;
            if (!directory) throw new Error("A local folder is not available for this document.");

            const localUri = `${directory}Final_Compounding_${Date.now()}.pdf`;
            const download = await FileSystem.downloadAsync(url, localUri, {
                headers: {
                    Authorization: `Bearer ${token}`,
                    Accept: "application/pdf,application/octet-stream,application/json",
                },
            });

            if (download.status < 200 || download.status >= 300) {
                try { await FileSystem.deleteAsync(download.uri, { idempotent: true }); } catch { }
                if (download.status === 401) throw new Error("Your session has expired. Please log in again.");
                if (download.status === 403) throw new Error("You are not authorized to access this document.");
                if (download.status === 404) throw new Error("The final compounding document was not found.");
                throw new Error(`Document could not be downloaded (HTTP ${download.status}).`);
            }

            const info = await FileSystem.getInfoAsync(download.uri);
            if (!info.exists || (info.size ?? 0) < 1) {
                throw new Error("The server returned an empty document.");
            }

            const mimeType = download.headers?.["Content-Type"] || "application/pdf";
            if (!(await Sharing.isAvailableAsync())) {
                Alert.alert("Document downloaded", `Saved at: ${download.uri}`);
                return;
            }

            await Sharing.shareAsync(download.uri, {
                mimeType,
                dialogTitle: "View Final Compounding Document",
            });
        } catch (error: any) {
            console.log("Final compounding document error:", error?.message || error);
            Alert.alert("Unable to open document", error?.message || "Please try again.");
        } finally {
            setDownloadingDocument(null);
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
                setCompoundingData(safeObject(response?.compoundingData));
                setAdjudicationSignedRequestPath(response?.adjudicationSignedRequestPath || null);
                setProsecutionAppSignedPath(response?.prosecutionAppSignedPath || null);
                setProsecutionReportsData(safeArray(response?.prosecutionReportsData));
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
        const events: TimelineEvent[] = history.map((item, index) => {
            const historyType = String(item.historyType || item.history_type || "APPLICATION").toUpperCase();
            const timelineStatus = String(
                item.timelineStatus || item.timeline_status || item.rawStatus || item.status || "Application Update"
            );
            const statusLabel = historyType === "APPLICATION" && timelineStatus === "PROSECUTION_INITIATED"
                ? "Prosecution Requested Approved"
                : historyType === "APPLICATION" && timelineStatus === "PROSECUTION_COMPLETE"
                    ? "Prosecution Proceedings & Inspection Findings Uploaded"
                    : String(item.status || titleCase(timelineStatus));
            const snapshot = safeObject(item.snapshotData ?? item.snapshot_data ?? item.payload);

            // ComplianceHistory.snapshot_data stores a snapshot of the whole
            // ComplianceData record. The actual per-event form data is nested
            // inside official_compliance_data / employer_compliance_data.
            const officialSnapshotEntries = safeArray(snapshot.official_compliance_data);
            const employerSnapshotEntries = safeArray(snapshot.employer_compliance_data);

            const latestOfficialSnapshot = safeObject(
                officialSnapshotEntries[officialSnapshotEntries.length - 1]
            );
            const latestEmployerSnapshot = safeObject(
                employerSnapshotEntries[employerSnapshotEntries.length - 1]
            );

            let kind: TimelineEvent["kind"] = "application";
            let eventPayload: AnyRecord = item;
            if (
                historyType === "APPLICATION" &&
                timelineStatus === "INSPECTION_CLOSED"
            ) {
                kind = "initiated";

                const officialEntries = safeArray(
                    complianceData.official_compliance_data
                );

                eventPayload = safeObject(
                    officialEntries[officialEntries.length - 1]
                );
            }
            else if (historyType === "APPLICATION" && timelineStatus === "PROSECUTION_INITIATED") {
                kind = "prosecutionApproved";
                eventPayload = { signed_order_path: prosecutionAppSignedPath };
            } else if (historyType === "APPLICATION" && timelineStatus === "PROSECUTION_COMPLETE") {
                kind = "prosecutionComplete";
                eventPayload = { documents: prosecutionReportsData };
            } else if (historyType === "APPLICATION" && timelineStatus === "COMPOUNDING_REQUEST_SENT") {
                kind = "officialCompounding";
                eventPayload = {
                    official_action: safeObject(compoundingData.official_action),
                };
            } else if (
                historyType === "APPLICATION" &&
                timelineStatus === "ADJUDICATION_INITIATED"
            ) {
                kind = "adjudicationInitiated";
                eventPayload = { signed_order_path: adjudicationSignedRequestPath };
            } else if (
                historyType === "APPLICATION" &&
                timelineStatus === "FINAL_ADJUDICATION_COMPLETED"
            ) {
                kind = "finalAdjudication";
                eventPayload = compoundingData;
            } else if (historyType === "APPLICATION" && timelineStatus === "COMPOUNDING_ACCEPTED") {
                kind = "compoundingAccepted";
                eventPayload = {
                    ...compoundingData,
                    employer_action: safeObject(compoundingData.employer_action),
                };
            } else if (
                historyType === "APPLICATION" &&
                timelineStatus === "FINAL_COMPOUNDING_COMPLETED"
            ) {
                kind = "finalCompounding";
                eventPayload = compoundingData;
            }

            if (historyType === "COMPLIANCE") {
                if (timelineStatus === "COMPLIANCE_INITIATED") {
                    kind = "initiated";
                    eventPayload = latestOfficialSnapshot;
                } else if (
                    timelineStatus === "COMPLIANCE_RESPONSE_SUBMITTED" ||
                    timelineStatus === "COMPLIANCE_RESPONSE_RESUBMITTED"
                ) {
                    // Regular employer compliance responses remain separate
                    // from the Show Cause reply saved under showcase_notice.
                    kind = "employer";
                    eventPayload = latestEmployerSnapshot;
                } else if (timelineStatus === "SHOW_CAUSE_REPLY_SUBMITTED") {
                    kind = "showCauseReply";
                    const showCauseSnapshot = safeObject(snapshot.showcase_notice);
                    eventPayload = safeObject(showCauseSnapshot.employer_reply);
                } else if (timelineStatus === "COMPLIANCE_REINITIATED") {
                    kind = "official";
                    eventPayload = latestOfficialSnapshot;
                } else if (timelineStatus === "SHOW_CAUSE_NOTICE_ISSUED") {
                    kind = "notice";
                    eventPayload = snapshot;
                }

                // Keep the actor label available to the existing timeline UI.
                eventPayload = {
                    ...eventPayload,
                    personLabel: item.personLabel || item.person_label || "Action By",
                };
            }

            return {
                id: `${historyType.toLowerCase()}-${item.id ?? index}`,
                category: historyType === "COMPLIANCE" ? "Compliance" : "Application",
                status: statusLabel,
                date: item.date || formatDate(item.createdAt || item.created_at),
                sortDate: parseDate(item.createdAt || item.created_at || item.date),
                actorName: item.personName || item.person_name || item.receiverName || item.senderName,
                actorRole: item.personRole || item.person_role || item.receiverRole || item.senderRole || (historyType === "COMPLIANCE" ? "Officer" : ""),
                actorOffice: item.personOffice || item.person_office || item.receiverOffice || item.senderOffice,
                remarks: item.remarks,
                kind,
                payload: eventPayload,
            };
        });

        events.sort((a, b) => a.sortDate - b.sortDate);
        if (events.length) events[events.length - 1].current = true;
        return events;
    }, [history,complianceData, compoundingData, adjudicationSignedRequestPath, prosecutionAppSignedPath, prosecutionReportsData]);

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
                                                {item.payload?.personLabel || item.payload?.person_label || (item.kind === "application" ? "RECEIVER / ACTION BY" : "ACTION BY")}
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
                                            <EmployerSubmission
                                                entry={safeObject(item.payload)}
                                                onOpenDocument={openComplianceDocument}
                                                downloadingDocument={downloadingDocument}
                                            />
                                        )}
                                        {item.kind === "official" && (
                                            <OfficialReview
                                                entry={safeObject(item.payload)}
                                                onOpenDocument={openComplianceDocument}
                                                downloadingDocument={downloadingDocument}
                                            />
                                        )}
                                        {item.kind === "notice" && (() => {
                                            const noticeRecord = safeObject(
                                                safeObject(item.payload).showcase_notice
                                            );
                                            const notice = safeObject(noticeRecord.officer_notice);
                                            return (
                                                <View style={styles.detailPanel}>
                                                    <Text style={styles.panelTitle}>Show Cause Notice Issued</Text>
                                                    <InfoLine label="Notice Number" value={notice.notice_no} />
                                                    <InfoLine label="Memo Number" value={notice.memo_no} />
                                                    <InfoLine label="Memo Date" value={notice.memo_date ? formatDate(notice.memo_date) : null} />
                                                    <InfoLine label="Issued By" value={notice.issued_by_name} />
                                                    <InfoLine label="Issued On" value={notice.issued_at ? formatDate(notice.issued_at) : item.date} />
                                                    <InfoLine label="Status" value={notice.status ? titleCase(notice.status) : null} />
                                                    <DocumentRow
                                                        label="Show Cause Notice PDF"
                                                        path={notice.pdf_path}
                                                        onPress={notice.pdf_path ? () => openShowCauseDocument(notice.pdf_path) : undefined}
                                                        loading={downloadingDocument === notice.pdf_path}
                                                    />
                                                    {!!item.remarks && <InfoLine label="Remarks" value={item.remarks} />}
                                                </View>
                                            );
                                        })()}
                                        {item.kind === "showCauseReply" && (
                                            <View style={styles.detailPanel}>
                                                <Text style={styles.panelTitle}>Employer Show Cause Reply</Text>
                                                <InfoLine label="Submitted On" value={item.payload?.submitted_at ? formatDate(item.payload.submitted_at) : item.date} />
                                                <InfoLine label="Reply" value={item.payload?.reply_text} />
                                                <DocumentRow
                                                    label="Employer Reply PDF"
                                                    path={item.payload?.reply_path}
                                                    onPress={item.payload?.reply_path ? () => openShowCauseDocument(item.payload.reply_path) : undefined}
                                                    loading={downloadingDocument === item.payload?.reply_path}
                                                />
                                            </View>
                                        )}
                                        {item.kind === "compoundingAccepted" && (
                                            <View style={styles.detailPanel}>
                                                <Text style={styles.panelTitle}>Employer Compounding Action</Text>
                                                <View style={styles.compoundingActionBox}>
                                                    <View style={styles.compoundingActionHeader}>
                                                        <Text style={styles.compoundingActionTitle}>Employer Response</Text>
                                                        <Text style={styles.compoundingAcceptedBadge}>
                                                            {[true, 1, "1", "true", "TRUE"].includes(safeObject(item.payload?.employer_action).accepted) ? "Accepted" : "Rejected"}
                                                        </Text>
                                                    </View>
                                                    <Text style={styles.infoValue}>
                                                        {safeObject(item.payload?.employer_action).remarks || "Not available"}
                                                    </Text>
                                                    <Text style={styles.compoundingDate}>
                                                        {formatDate(safeObject(item.payload?.employer_action).action_date)}
                                                    </Text>
                                                </View>
                                            </View>
                                        )}
                                        {item.kind === "officialCompounding" && (
                                            <View style={styles.detailPanel}>
                                                <Text style={styles.panelTitle}>Official Compounding Action</Text>
                                                <View style={[styles.compoundingActionBox, styles.officialActionBox]}>
                                                    <View style={styles.compoundingActionHeader}>
                                                        <Text style={styles.compoundingActionTitle}>Office Remarks</Text>
                                                        <Text style={styles.officialActionBadge}>Official Action</Text>
                                                    </View>
                                                    <Text style={styles.infoValue}>
                                                        {safeObject(item.payload?.official_action).remarks || "Not available"}
                                                    </Text>
                                                    <Text style={styles.compoundingDate}>
                                                        {formatDate(safeObject(item.payload?.official_action).action_date)}
                                                    </Text>
                                                </View>
                                            </View>
                                        )}

                                        {item.kind === "prosecutionApproved" && (
                                            <View style={styles.detailPanel}>
                                                <Text style={styles.panelTitle}>Prosecution Approval Doc</Text>
                                                <DocumentRow
                                                    label="Prosecution Approval Document"
                                                    path={item.payload?.signed_order_path}
                                                    onPress={item.payload?.signed_order_path ? () => openProsecutionDocument(item.payload.signed_order_path) : undefined}
                                                    loading={downloadingDocument === item.payload?.signed_order_path}
                                                />
                                            </View>
                                        )}

                                        {item.kind === "prosecutionComplete" && (
                                            <View style={styles.detailPanel}>
                                                <Text style={styles.panelTitle}>Prosecution Documents</Text>
                                                {safeArray(item.payload?.documents).length > 0 ? (
                                                    safeArray(item.payload?.documents).map((document: AnyRecord, documentIndex: number) => (
                                                        <DocumentRow
                                                            key={`${document.file_path || "prosecution"}-${documentIndex}`}
                                                            label={document.document_type || "Prosecution Document"}
                                                            path={document.file_path}
                                                            onPress={document.file_path ? () => openProsecutionDocument(document.file_path) : undefined}
                                                            loading={downloadingDocument === document.file_path}
                                                        />
                                                    ))
                                                ) : (
                                                    <Text style={styles.mutedText}>No prosecution documents available.</Text>
                                                )}
                                            </View>
                                        )}

                                        {item.kind === "adjudicationInitiated" && (
                                            <View style={styles.detailPanel}>
                                                <Text style={styles.panelTitle}>Adjudication Request Data</Text>
                                                <DocumentRow
                                                    label="Adjudication Request Document"
                                                    path={item.payload?.signed_order_path}
                                                    onPress={item.payload?.signed_order_path ? openAdjudicationDocument : undefined}
                                                    loading={downloadingDocument === "adjudication-request"}
                                                />
                                            </View>
                                        )}

                                        {item.kind === "finalAdjudication" && (
                                            <View style={styles.detailPanel}>
                                                <Text style={styles.panelTitle}>Final Adjudication Document</Text>
                                                <DocumentRow
                                                    label={item.payload?.document_name || "Final Adjudication Document"}
                                                    path={item.payload?.document_path}
                                                    onPress={item.payload?.document_path ? openCompoundingDocument : undefined}
                                                    loading={downloadingDocument === "final-compounding"}
                                                />
                                            </View>
                                        )}

                                        {item.kind === "finalCompounding" && (
                                            <View style={styles.detailPanel}>
                                                <Text style={styles.panelTitle}>Final Compounding Document</Text>
                                                <DocumentRow
                                                    label={item.payload?.document_name || "Final Compounding Document"}
                                                    path={item.payload?.document_path}
                                                    onPress={item.payload?.document_path ? openCompoundingDocument : undefined}
                                                    loading={downloadingDocument === "final-compounding"}
                                                />
                                            </View>
                                        )}
                                    </View>
                                </View>
                            )}
                        />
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

    compoundingActionBox: { backgroundColor: "#ECFDF5", borderColor: "#A7F3D0", borderWidth: 1, borderRadius: 10, padding: 13, gap: 10 },
    compoundingActionHeader: { flexDirection: "row", justifyContent: "space-between", alignItems: "center", gap: 8 },
    compoundingActionTitle: { color: "#334155", fontSize: 13, fontWeight: "700" },
    compoundingAcceptedBadge: { color: "#047857", backgroundColor: "#D1FAE5", paddingHorizontal: 10, paddingVertical: 5, borderRadius: 16, fontSize: 11, fontWeight: "800" },
    compoundingDate: { color: "#64748B", fontSize: 11, borderTopWidth: 1, borderTopColor: "#D1FAE5", paddingTop: 8 },
    officialActionBox: { backgroundColor: "#EFF6FF", borderColor: "#BFDBFE" },
    officialActionBadge: { color: "#1D4ED8", backgroundColor: "#DBEAFE", paddingHorizontal: 10, paddingVertical: 5, borderRadius: 16, fontSize: 11, fontWeight: "800" },
});
