// screens/BottomNav.jsx
import { View, Text, Pressable, StyleSheet } from 'react-native';
import { useNavigation } from '@react-navigation/native';

export default function BottomNav({ active }) {
  const navigation = useNavigation();

  return (
    <View style={s.container}>
      <Pressable style={s.tab} onPress={() => navigation.navigate('Territories')}>
        <Text style={[s.text, active === 'Territories' && s.activeText]}>
          Territories
        </Text>
      </Pressable>

      <View style={s.tab}>
        <Text style={s.text}>Leaderboard</Text>
      </View>

      <Pressable style={s.tab} onPress={() => navigation.navigate('Home')}>
        <Text
          style={[
            s.text,
            (active === 'Home' || active === 'Start') && s.activeText,
          ]}
        >
          Start
        </Text>
      </Pressable>

      <View style={s.tab}>
        <Text style={s.text}>Challenge</Text>
      </View>

      <Pressable style={s.tab} onPress={() => navigation.navigate('Profile')}>
        <Text style={[s.text, active === 'Profile' && s.activeText]}>
          Profile
        </Text>
      </Pressable>
    </View>
  );
}

const s = StyleSheet.create({
  container: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingVertical: 10,
    borderTopWidth: 1,
    borderTopColor: '#0f2f28',
  },
  tab: {
    paddingVertical: 8,
    paddingHorizontal: 6,
  },
  text: {
    color: '#81d9bb',
    fontSize: 12,
    fontWeight: '400',
  },
  activeText: {
    color: '#e7fff5',
    fontWeight: '700',
  },
});
