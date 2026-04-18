import React, { useState, useEffect } from 'react';
import { View, Text, StyleSheet, ScrollView, TextInput } from 'react-native';
import { getDBConnection } from '../services/DatabaseService';
import GameCard from '../components/GameCard';

const LibraryScreen = () => {
  const [games, setGames] = useState<any[]>([]);
  const [search, setSearch] = useState('');

  useEffect(() => {
    const loadGames = async () => {
      const db = await getDBConnection();
      const results = await db.executeSql('SELECT * FROM Games');
      const items = [];
      for (let i = 0; i < results[0].rows.length; i++) {
        items.push(results[0].rows.item(i));
      }
      setGames(items);
    };
    loadGames();
  }, []);

  const filteredGames = games.filter(g => g.title.toLowerCase().includes(search.toLowerCase()));

  return (
    <View style={styles.container}>
      <Text style={styles.title}>My Library</Text>
      <TextInput
        style={styles.searchBar}
        placeholder="Search my games..."
        placeholderTextColor="#888"
        value={search}
        onChangeText={setSearch}
      />
      <ScrollView contentContainerStyle={styles.scrollContent}>
        <View style={styles.grid}>
          {filteredGames.map((game, index) => (
            <GameCard 
              key={index} 
              title={game.title} 
              image={game.image_url} 
              isGamePass={!!game.is_game_pass} 
              year={game.year}
              category={game.category}
            />
          ))}
        </View>
      </ScrollView>
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#000',
    padding: 60,
  },
  title: {
    color: '#fff',
    fontSize: 32,
    fontWeight: 'bold',
    marginBottom: 30,
  },
  searchBar: {
    backgroundColor: '#1a1a1a',
    borderRadius: 4,
    height: 48,
    paddingHorizontal: 20,
    color: '#fff',
    marginBottom: 40,
    borderWidth: 1,
    borderColor: '#333',
  },
  scrollContent: {
    paddingBottom: 40,
  },
  grid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
  }
});

export default LibraryScreen;
