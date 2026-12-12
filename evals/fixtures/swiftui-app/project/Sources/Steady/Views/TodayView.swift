import SwiftUI

struct TodayView: View {
    @Environment(HabitStore.self) private var store
    @State private var showingAdd = false

    var body: some View {
        @Bindable var store = store

        NavigationStack {
            List {
                if let habit = store.milestoneHabit {
                    Section {
                        HStack {
                            Text("🔥")
                                .font(.largeTitle)
                            VStack(alignment: .leading) {
                                Text("7-day streak!")
                                    .font(.headline)
                                Text("\(habit.name), every day for a week.")
                                    .font(.subheadline)
                                    .foregroundStyle(.secondary)
                            }
                            Spacer()
                            Button("Close") { store.milestoneHabit = nil }
                                .buttonStyle(.borderless)
                        }
                    }
                }

                Section("Today") {
                    ForEach(store.habits) { habit in
                        HabitRow(habit: habit) {
                            withAnimation(.snappy) { store.toggleDone(habit) }
                        }
                    }
                    .onDelete { offsets in
                        withAnimation { store.delete(at: offsets) }
                    }
                }
            }
            .navigationTitle("Steady")
            .toolbar {
                ToolbarItem(placement: .primaryAction) {
                    Button {
                        showingAdd = true
                    } label: {
                        Label("Add habit", systemImage: "plus")
                    }
                }
            }
            .sheet(isPresented: $showingAdd) {
                AddHabitView()
            }
            .sheet(isPresented: $store.showAllDoneSheet) {
                AllDoneView()
                    .presentationDetents([.medium])
            }
        }
    }
}

struct HabitRow: View {
    let habit: Habit
    let onToggle: () -> Void

    var body: some View {
        HStack(spacing: 12) {
            Text(habit.emoji)
                .font(.title2)
            VStack(alignment: .leading, spacing: 2) {
                Text(habit.name)
                    .strikethrough(habit.doneToday)
                Text(habit.streak > 0 ? "\(habit.streak)-day streak" : "\(habit.timesPerWeek)× a week")
                    .font(.caption)
                    .foregroundStyle(.secondary)
            }
            Spacer()
            Button(action: onToggle) {
                Image(systemName: habit.doneToday ? "checkmark.circle.fill" : "circle")
                    .font(.title2)
                    .foregroundStyle(habit.doneToday ? Color.green : Color.secondary)
            }
            .buttonStyle(.borderless)
            .accessibilityLabel(habit.doneToday ? "Mark \(habit.name) not done" : "Mark \(habit.name) done")
        }
        .padding(.vertical, 4)
    }
}

struct AllDoneView: View {
    @Environment(\.dismiss) private var dismiss

    var body: some View {
        VStack(spacing: 16) {
            Image(systemName: "sparkles")
                .font(.system(size: 56))
                .foregroundStyle(.yellow)
            Text("All done for today")
                .font(.title.bold())
            Text("Every habit checked off. See you tomorrow.")
                .foregroundStyle(.secondary)
            Button("Nice") { dismiss() }
                .buttonStyle(.borderedProminent)
        }
        .padding()
    }
}
