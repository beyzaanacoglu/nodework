import React from 'react';
import { StyleSheet, View } from 'react-native';
import { Tabs } from 'expo-router';
import { Newspaper, Orbit, QrCode, Radio, User } from 'lucide-react-native';
import { colors, fonts } from '../../theme/theme';
import { useEventArenaStore } from '../../store/useEventArenaStore';
import { useActiveTheme } from '../../hooks/useActiveTheme';

export default function TabsLayout() {
  const activeEventId = useEventArenaStore((s) => s.activeEventId);
  const active = useActiveTheme();

  return (
    <Tabs
      screenOptions={{
        headerShown: false,
        tabBarStyle: {
          backgroundColor: '#0B101B',
          borderTopWidth: 1,
          borderTopColor: colors.borderPearlescent,
          height: 66,
          paddingBottom: 8,
          paddingTop: 6,
        },
        tabBarActiveTintColor: active.primaryAccent,
        // Global Separation Rule: unselected tabs use Muted Steel Slate (#5C82A6)
        tabBarInactiveTintColor: active.steelSlate,
        tabBarLabelStyle: {
          fontFamily: fonts.mono,
          fontSize: 9,
          letterSpacing: 0.8,
          textTransform: 'uppercase',
        },
      }}
    >
      <Tabs.Screen
        name="index"
        options={{
          title: 'Focus',
          tabBarIcon: ({ color, size }) => <Orbit size={size - 2} color={color} />,
        }}
      />
      <Tabs.Screen
        name="feed"
        options={{
          title: 'Feed',
          tabBarIcon: ({ color, size }) => <Newspaper size={size - 2} color={color} />,
        }}
      />
      <Tabs.Screen
        name="arena"
        options={{
          title: 'Events',
          tabBarIcon: ({ color, size }) => (
            <View>
              <Radio size={size - 2} color={color} />
              {activeEventId ? (
                <View style={[styles.liveDot, { backgroundColor: active.primaryAccent }]} />
              ) : null}
            </View>
          ),
        }}
      />
      <Tabs.Screen
        name="connect"
        options={{
          title: 'Connect',
          tabBarIcon: ({ color, size }) => <QrCode size={size - 2} color={color} />,
        }}
      />
      <Tabs.Screen
        name="profile"
        options={{
          title: 'Profile',
          tabBarIcon: ({ color, size }) => <User size={size - 2} color={color} />,
        }}
      />
      {/* Keep Contacts Directory routable via /contacts without crowding the 5-tab bar */}
      <Tabs.Screen
        name="contacts"
        options={{
          href: null,
        }}
      />
    </Tabs>
  );
}

const styles = StyleSheet.create({
  liveDot: {
    position: 'absolute',
    top: -2,
    right: -4,
    width: 6,
    height: 6,
    borderRadius: 3,
  },
});
