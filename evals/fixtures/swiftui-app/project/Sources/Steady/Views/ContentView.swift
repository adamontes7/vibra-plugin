import SwiftUI

struct ContentView: View {
    @State private var selectedTab = 0

    var body: some View {
        TabView(selection: $selectedTab) {
            TodayView()
                .tabItem { Label("Today", systemImage: "checkmark.circle") }
                .tag(0)

            HistoryView()
                .tabItem { Label("History", systemImage: "calendar") }
                .tag(1)
        }
    }
}
