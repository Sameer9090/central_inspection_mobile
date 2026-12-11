
import React from "react";
import { StyleSheet, Text, View } from "react-native";

type Row = {
  label: string;
  value?: any;
  children?: Row[];
};


export default function InspectionTable({
  rows,
  startNumber = 1,
}: {
  rows: Row[];
  startNumber?: number;
}) {
  return (
    <View style={styles.table}>
      <View style={styles.headerRow}>
        <Text style={[styles.cell, styles.sl]}>Sl</Text>
        <Text style={[styles.cell, styles.criteria]}>Criteria</Text>
        <Text style={[styles.cell, styles.finding]}>Finding</Text>
      </View>

      {rows.map((item, index) => (
        <React.Fragment key={index}>
          <View style={styles.row}>
            <Text style={[styles.cell, styles.sl]}>
              {startNumber + index}
            </Text>

            {item.children?.length ? (
              <Text style={[styles.cell, styles.groupCriteria]}>
                {item.label}
              </Text>
            ) : (
              <>
                <Text style={[styles.cell, styles.criteria]}>
                  {item.label}
                </Text>
                <Text
                  style={[
                    styles.cell,
                    styles.finding,
                    item.value === "Yes"
                      ? styles.yes
                      : item.value === "No"
                        ? styles.no
                        : null,
                  ]}
                >
                  {item.value || "-"}
                </Text>
              </>
            )}
          </View>

          {item.children?.map((child, childIndex) => (
            <View key={`${index}-${childIndex}`} style={styles.row}>
              <Text style={[styles.cell, styles.sl]} />
              <Text style={[styles.cell, styles.childCriteria]}>
                {`(${["i", "ii", "iii", "iv", "v", "vi"][childIndex] || childIndex + 1}) ${child.label}`}
              </Text>
              <Text
                style={[
                  styles.cell,
                  styles.finding,
                  child.value === "Yes"
                    ? styles.yes
                    : child.value === "No"
                      ? styles.no
                      : null,
                ]}
              >
                {child.value || "-"}
              </Text>
            </View>
          ))}
        </React.Fragment>
      ))}
    </View>
  );
}


const styles = StyleSheet.create({
  table: {
    borderWidth: 1,
    borderColor: "#ccc",
    marginTop: 10,
    marginBottom: 20,
    borderRadius: 6,
    overflow: "hidden",
  },
  headerRow: {
    flexDirection: "row",
    backgroundColor: "#0D47A1",
  },
  row: {
    flexDirection: "row",
    borderTopWidth: 1,
    borderColor: "#ddd",
    alignItems: "center",
  },
  cell: {
    padding: 10,
    fontSize: 13,
    color: "#333",
  },
  sl: {
    width: 45,
    textAlign: "center",
  },
  criteria: {
    flex: 1,
  },
  groupCriteria: {
    flex: 1,
    fontWeight: "500",
  },
  childCriteria: {
    flex: 1,
    paddingLeft: 30,
  },
  finding: {
    width: 110,
    textAlign: "center",
    fontWeight: "600",
  },
  yes: {
    color: "green",
  },
  no: {
    color: "red",
  },
});
