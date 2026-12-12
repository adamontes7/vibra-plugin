import SwiftUI

struct HistoryView: View {
    @Environment(HabitStore.self) private var store
    @State private var confirmingReset = false

    var body: some View {
        NavigationStack {
            List {
                if store.history.isEmpty {
                    Text("No history yet. Check off a habit to start.")
                        .foregroundStyle(.secondary)
                }
                ForEach(store.history) { day in
                    HStack {
                        Text(day.date, format: .dateTime.weekday(.wide).month().day())
                        Spacer()
                        Text("\(day.completed)/\(day.total)")
                            .monospacedDigit()
                            .foregroundStyle(day.completed == day.total ? Color.green : Color.secondary)
                    }
                }

                Section {
                    Button("Reset all progress", role: .destructive) {
                        confirmingReset = true
                    }
                }
            }
            .navigationTitle("History")
            .confirmationDialog("Reset all progress?", isPresented: $confirmingReset, titleVisibility: .visible) {
                Button("Reset streaks and history", role: .destructive) {
                    withAnimation { store.resetAllProgress() }
                }
                Button("Cancel", role: .cancel) {}
            } message: {
                Text("Every streak goes back to zero. This can't be undone.")
            }
        }
    }
}
