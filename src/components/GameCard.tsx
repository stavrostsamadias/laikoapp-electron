import React from 'react';
import { View, Text, StyleSheet, Image, TouchableOpacity } from 'react-native';

interface GameCardProps {
  title: string;
  image?: string;
  isGamePass?: boolean;
  year?: number;
  category?: string;
}

const imageMap: { [key: string]: any } = {
  nebula: require('../assets/nebula.png'),
  pulse: require('../assets/pulse.png'),
  shadow: require('../assets/shadow.png'),
};

const GameCard = ({ title, image, isGamePass, year, category }: GameCardProps) => {
  const source = image && imageMap[image] ? imageMap[image] : null;

  return (
    <TouchableOpacity style={styles.card} activeOpacity={0.7}>
      <View style={styles.imageContainer}>
        {source ? (
          <Image source={source} style={styles.image} />
        ) : (
          <View style={[styles.image, { backgroundColor: '#1a1a1a' }]}>
            <Text style={styles.placeholderText}>🎮</Text>
          </View>
        )}
        
        {isGamePass && (
          <View style={styles.gamePassBadge}>
            <Text style={styles.badgeText}>GAME PASS</Text>
          </View>
        )}
      </View>
      <View style={styles.info}>
        <Text style={styles.title} numberOfLines={1}>{title}</Text>
        <View style={styles.metadata}>
            {category && <Text style={styles.metaText}>{category}</Text>}
            {year && <Text style={styles.metaText}> • {year}</Text>}
        </View>
      </View>
    </TouchableOpacity>
  );
};

const styles = StyleSheet.create({
  card: {
    width: 170,
    marginRight: 20,
    marginBottom: 30,
  },
  imageContainer: {
    width: 170,
    height: 226, 
    borderRadius: 6,
    overflow: 'hidden',
    backgroundColor: '#1a1a1a',
    borderWidth: 2,
    borderColor: 'rgba(255,255,255,0.05)',
  },
  image: {
    width: '100%',
    height: '100%',
    resizeMode: 'cover',
  },
  placeholderText: {
    fontSize: 40,
    opacity: 0.3,
    textAlign: 'center',
  },
  gamePassBadge: {
    position: 'absolute',
    top: 10,
    left: 10,
    backgroundColor: '#107C10',
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: 2,
  },
  badgeText: {
    color: '#FFFFFF',
    fontSize: 9,
    fontWeight: '900',
    letterSpacing: 0.5,
  },
  info: {
    marginTop: 10,
  },
  title: {
    color: '#FFFFFF',
    fontSize: 14,
    fontWeight: '700',
  },
  metadata: {
    flexDirection: 'row',
    marginTop: 4,
  },
  metaText: {
    color: '#888',
    fontSize: 11,
    fontWeight: '500',
  }
});

export default GameCard;
