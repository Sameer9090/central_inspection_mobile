
import { API } from "./api";

export const getTrackApplications = async (
    page = 1,
    search = "",
    submissionLocation = "",
    viewType = ""
) => {
    try {
        const response = await API.get("/track-applications", {
            params: {
                page,
                search,
                submission_location: submissionLocation,
                view_type: viewType,
            },
        });

        return response.data;
    } catch (error: any) {
        console.log("TRACK APPLICATIONS ERROR:", error.message);
        console.log("STATUS:", error.response?.status);
        console.log("SERVER RESPONSE:", error.response?.data);
        throw error;
    }
};
