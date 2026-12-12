import Foundation

struct Habit: Identifiable, Hashable {
    let id: UUID
    var name: String
    var emoji: String
    var timesPerWeek: Int
    var remindDaily: Bool
    var reminderTime: Date
    var doneToday: Bool
    var streak: Int

    init(name: String, emoji: String = "✨", timesPerWeek: Int = 7, remindDaily: Bool = false,
         reminderTime: Date = .now, doneToday: Bool = false, streak: Int = 0) {
        self.id = UUID()
        self.name = name
        self.emoji = emoji
        self.timesPerWeek = timesPerWeek
        self.remindDaily = remindDaily
        self.reminderTime = reminderTime
        self.doneToday = doneToday
        self.streak = streak
    }
}

struct DayRecord: Identifiable {
    let id = UUID()
    let date: Date
    let completed: Int
    let total: Int
}
