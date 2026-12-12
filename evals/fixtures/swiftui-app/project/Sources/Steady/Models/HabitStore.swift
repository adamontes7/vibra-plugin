import Foundation
import Observation

@Observable
final class HabitStore {
    var habits: [Habit] = [
        Habit(name: "Drink water", emoji: "💧", streak: 4),
        Habit(name: "Read 10 pages", emoji: "📖", timesPerWeek: 5, streak: 6),
        Habit(name: "Stretch", emoji: "🧘", timesPerWeek: 3, remindDaily: true, streak: 1),
    ]

    var history: [DayRecord] = (1...14).map { offset in
        DayRecord(date: Calendar.current.date(byAdding: .day, value: -offset, to: .now)!,
                  completed: Int.random(in: 0...3), total: 3)
    }

    /// Set when the last open habit is checked off today.
    var showAllDoneSheet = false
    /// Set when a habit reaches a 7-day streak.
    var milestoneHabit: Habit?

    var allDone: Bool { !habits.isEmpty && habits.allSatisfy(\.doneToday) }

    func toggleDone(_ habit: Habit) {
        guard let index = habits.firstIndex(where: { $0.id == habit.id }) else { return }
        let wasAllDone = allDone
        habits[index].doneToday.toggle()

        if habits[index].doneToday {
            habits[index].streak += 1
            if habits[index].streak == 7 {
                milestoneHabit = habits[index]
            }
        } else {
            habits[index].streak = max(0, habits[index].streak - 1)
        }

        if allDone && !wasAllDone {
            showAllDoneSheet = true
        }
    }

    func add(_ habit: Habit) {
        habits.append(habit)
    }

    func delete(at offsets: IndexSet) {
        for index in offsets.sorted(by: >) {
            habits.remove(at: index)
        }
    }

    func resetAllProgress() {
        for index in habits.indices {
            habits[index].doneToday = false
            habits[index].streak = 0
        }
        history.removeAll()
    }
}
