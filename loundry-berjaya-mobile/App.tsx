import React from 'react';
import { ActivityIndicator, View } from 'react-native';
import { NavigationContainer } from '@react-navigation/native';
import { createNativeStackNavigator } from '@react-navigation/native-stack';
import { createBottomTabNavigator } from '@react-navigation/bottom-tabs';
import { Ionicons } from '@expo/vector-icons';
import { LoginScreen, RegisterScreen } from './src/screens/AuthScreens';
import HomeScreen from './src/screens/HomeScreen';
import {
  CreateOrderScreen,
  MyOrdersScreen,
  OrderDetailScreen,
  ProfileScreen,
  ServiceDetailScreen,
} from './src/screens/CustomerScreens';
import { C } from './src/components/UI';
import { AuthProvider, useAuth } from './src/context/AuthContext';
import { RootStackParamList, MainTabParamList } from './src/types/navigation';

const Stack = createNativeStackNavigator<RootStackParamList>();
const Tab = createBottomTabNavigator<MainTabParamList>();

function MainTabs() {
  return (
    <Tab.Navigator
      screenOptions={({ route }) => ({
        headerTitleStyle: { fontWeight: '800', color: C.navy },
        headerStyle: { backgroundColor: C.white },
        tabBarActiveTintColor: C.blue,
        tabBarInactiveTintColor: '#98A4B1',
        tabBarLabelStyle: { fontSize: 10, fontWeight: '700' },
        tabBarStyle: {
          height: 62,
          paddingTop: 7,
          paddingBottom: 7,
          borderTopColor: C.line,
          backgroundColor: C.white,
        },
        tabBarIcon: ({ focused, color, size }) => {
          let iconName: keyof typeof Ionicons.glyphMap = 'home-outline';
          if (route.name === 'Beranda') {
            iconName = focused ? 'home' : 'home-outline';
          } else if (route.name === 'Pesanan') {
            iconName = focused ? 'receipt' : 'receipt-outline';
          } else if (route.name === 'Profil') {
            iconName = focused ? 'person' : 'person-outline';
          }
          return <Ionicons name={iconName} size={size} color={color} />;
        },
      })}
    >
      <Tab.Screen name="Beranda" component={HomeScreen} options={{ title: 'Beranda' }} />
      <Tab.Screen name="Pesanan" component={MyOrdersScreen} options={{ title: 'Pesanan Saya' }} />
      <Tab.Screen name="Profil" component={ProfileScreen} options={{ title: 'Profil Saya' }} />
    </Tab.Navigator>
  );
}

function RootNavigator() {
  const { customer, isLoadingAuth } = useAuth();

  // Menampilkan spinner selagi mengecek sesi di AsyncStorage
  if (isLoadingAuth) {
    return (
      <View style={{ flex: 1, justifyContent: 'center', alignItems: 'center', backgroundColor: C.bg }}>
        <ActivityIndicator size="large" color={C.blue} />
      </View>
    );
  }

  return (
    <NavigationContainer>
      <Stack.Navigator
        screenOptions={{
          headerTintColor: C.navy,
          headerTitleStyle: { fontWeight: '800' },
          headerStyle: { backgroundColor: C.white },
          contentStyle: { backgroundColor: C.bg },
        }}
      >
        {customer == null ? (
          // Belum login: Tampilkan layar Login & Daftar
          <>
            <Stack.Screen name="Login" component={LoginScreen} options={{ headerShown: false }} />
            <Stack.Screen name="Register" component={RegisterScreen} options={{ title: 'Registrasi' }} />
          </>
        ) : (
          // Sudah login: Masuk ke Bottom Tab Navigator + Layar Detail
          <>
            <Stack.Screen name="MainApp" component={MainTabs} options={{ headerShown: false }} />
            <Stack.Screen name="ServiceDetail" component={ServiceDetailScreen} options={{ title: 'Detail Layanan' }} />
            <Stack.Screen name="CreateOrder" component={CreateOrderScreen} options={{ title: 'Pemesanan' }} />
            <Stack.Screen name="OrderDetail" component={OrderDetailScreen} options={{ title: 'Detail Pesanan' }} />
          </>
        )}
      </Stack.Navigator>
    </NavigationContainer>
  );
}

export default function App() {
  return (
    <AuthProvider>
      <RootNavigator />
    </AuthProvider>
  );
}
