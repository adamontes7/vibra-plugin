import SwiftUI

struct AddHabitView: View {
    @Environment(HabitStore.self) private var store
    @Environment(\.dismiss) private var dismiss

    @State private var name = ""
    @State private var emoji = "✨"
    @State private var timesPerWeek = 7
    @State private var remindDaily = false
    @State private var reminderTime = Calendar.current.date(bySettingHour: 8, minute: 0, second: 0, of: .now) ?? .now
    @State private var nameError: String?

    private let emojis = ["✨", "💧", "📖", "🧘", "🏃", "🥦", "😴", "✍️"]

    var body: some View {
        NavigationStack {
            Form {
                Section {
                    TextField("Habit name", text: $name)
                    if let nameError {
                        Text(nameError)
                            .font(.caption)
                            .foregroundStyle(.red)
                    }
                    Picker("Icon", selection: $emoji) {
                        ForEach(emojis, id: \.self) { Text($0).tag($0) }
                    }
                }

                Section("Goal") {
                    Stepper("\(timesPerWeek)× a week", value: $timesPerWeek, in: 1...7)
                }

                Section("Reminder") {
                    Toggle("Remind me daily", isOn: $remindDaily)
                    if remindDaily {
                        DatePicker("Time", selection: $reminderTime, displayedComponents: .hourAndMinute)
                    }
                }
            }
            .navigationTitle("New habit")
            .toolbar {
                ToolbarItem(placement: .cancellationAction) {
                    Button("Cancel") { dismiss() }
                }
                ToolbarItem(placement: .confirmationAction) {
                    Button("Save", action: save)
                }
            }
        }
    }

    private func save() {
        let trimmed = name.trimmingCharacters(in: .whitespacesAndNewlines)
        guard !trimmed.isEmpty else {
            withAnimation { nameError = "Give your habit a name" }
            return
        }
        store.add(Habit(name: trimmed, emoji: emoji, timesPerWeek: timesPerWeek,
                        remindDaily: remindDaily, reminderTime: reminderTime))
        dismiss()
    }
}
