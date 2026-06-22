import { motion } from 'motion/react';
import { ArrowRight, CheckCircle2, Shield, Truck, Footprints, Palette, Grid } from 'lucide-react';
import { Link } from 'react-router-dom';
import { useSiteConfig } from '../contexts/SiteConfigContext';

export default function Pavage() {
  const { appLanguage } = useSiteConfig();
  const isMg = appLanguage === 'mg';

  const features = [
    {
      icon: Footprints,
      title: isMg ? 'Lalana sy Tokotany' : 'Trafic Piéton',
      description: isMg 
        ? 'Mety tsara ho an’ny lalan-tsara ho an’olona mandeha an-tongotra, tokotany ary toerana fialan-tsasatra, azafady tompoko.' 
        : 'Idéal pour les allées, terrasses et espaces de promenade. Design élégant et antidérapant.'
    },
    {
      icon: Truck,
      title: isMg ? 'Mahazaka mavesatra' : 'Spécifique Poids Lourds',
      description: isMg 
        ? 'Rarivato namboarina manokana ho an’ny fiara mavesatra sy toeram-piantsonana lehibe, araka ny tokony ho izy tompoko.' 
        : 'Armature renforcée et épaisseur adaptée pour les zones de circulation intense et le stationnement industriel.'
    },
    {
      icon: Palette,
      title: isMg ? 'Karazany & Loko safidy' : 'Styles & Couleurs',
      description: isMg 
        ? 'Misy karazany mihoatra ny 20, ahitana endrika sy loko voajanahary maro samihafa mifanaraka amin’ny safidinareo tompoko.' 
        : 'Un éventail de plus de 20 modèles : contemporain, rustique, géométrique, avec une multitude de teintures naturelles.'
    },
    {
      icon: Shield,
      title: isMg ? 'Mafy sy Maharitra' : 'Haute Résistance',
      description: isMg 
        ? 'Rarivato tsy mivadika loko, mahazaka rano, orana, toetr’andro ratsy ary natao haharitra am-polo taona maro tompoko.' 
        : 'Résiste aux intempéries, aux hydrocarbures, et conçu pour durer des décennies sans perdre son éclat.'
    }
  ];

  const models = [
    { id: 1, name: 'Héritage', type: isMg ? 'Maivana / Mandeha an-tongotra' : 'Piéton / Léger', color: isMg ? 'Gris Matetika' : 'Gris Anthracite', img: 'https://images.unsplash.com/photo-1590494537128-4ceb0253457a?auto=format&fit=crop&q=80&w=600' },
    { id: 2, name: 'Urbax', type: isMg ? 'Mahazaka Mavesatra' : 'Poids Lourds', color: isMg ? 'Mena Biriky' : 'Rouge Brique', img: 'https://images.unsplash.com/photo-1518099074172-2e47ee6cb394?auto=format&fit=crop&q=80&w=600' },
    { id: 3, name: 'Eco-Block', type: isMg ? 'Mpandray rano' : 'Drainant', color: isMg ? 'Loko Fasika' : 'Sable Clair', img: 'https://images.unsplash.com/photo-1587635398284-4824388eac4b?auto=format&fit=crop&q=80&w=600' },
    { id: 4, name: 'Classic Plus', type: isMg ? 'Hiarahana' : 'Mixte', color: isMg ? 'Volombato mivika' : 'Gris Nuancé', img: 'https://images.unsplash.com/photo-1585832770485-e68a5dbcf5ed?auto=format&fit=crop&q=80&w=600' },
    { id: 5, name: 'Pavé Antique', type: isMg ? 'Mandeha an-tongotra' : 'Piéton', color: isMg ? 'Tany Mena nendsehina' : 'Terre Cuite', img: 'https://images.unsplash.com/photo-1621252179027-94459d278660?auto=format&fit=crop&q=80&w=600' },
    { id: 6, name: 'Industria', type: isMg ? 'Fiara Mavesatra dia mavesatra' : 'Extrême Poids Lourds', color: isMg ? 'Bikabika Mainty' : 'Noir Basalte', img: 'https://images.unsplash.com/photo-1517457492167-9c98af074d20?auto=format&fit=crop&q=80&w=600' },
  ];

  return (
    <div className="pb-12 bg-white">
      {/* Hero Section */}
      <section id="pavage-hero" className="px-6 py-24 md:py-32 bg-brand-dark text-white relative overflow-hidden">
        <div className="absolute inset-0 bg-[url('https://images.unsplash.com/photo-1590494537128-4ceb0253457a?auto=format&fit=crop&q=80&w=2000')] bg-cover bg-center opacity-20 mix-blend-overlay"></div>
        <div className="max-w-7xl mx-auto relative z-10 text-center mt-12">
          <motion.div
            initial={{ opacity: 0, y: 30 }}
            animate={{ opacity: 1, y: 0 }}
            className="inline-flex items-center gap-2 bg-brand-green/20 text-brand-green px-4 py-2 rounded-full text-sm font-bold uppercase tracking-wider mb-6"
          >
            <Grid size={16} />
            {isMg ? 'Rantsana Manokana tompoko' : 'Secteur Spécial'}
          </motion.div>
          <motion.h1 
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.1 }}
            className="text-4xl md:text-6xl lg:text-7xl font-display font-black mb-6"
          >
            {isMg ? 'RARIVATO' : 'PAVAGE'} <span className="text-brand-green">{isMg ? 'MANAMPY BIKA TOKOTANY' : 'AUTO-BLOQUANT'}</span>
          </motion.h1>
          <motion.p 
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.2 }}
            className="text-xl text-gray-300 max-w-3xl mx-auto font-light leading-relaxed mb-10"
          >
            {isMg 
              ? 'Mankasitraka tompoko. Ovay ho tsara bika indrindra ny tokotaninareo miaraka amin’ireo safidy miavaka mihoatra ny 20 karazana, mety ho an’ny mandeha an-tongotra na fiara mavesatra, azafady tompoko.'
              : "Transformez vos extérieurs avec notre gamme exclusive. Plus de 20 modèles au choix, adaptés à toutes vos exigences, de l'allée piétonne au stationnement pour poids lourds."}
          </motion.p>
        </div>
      </section>

      {/* Features */}
      <section className="py-20 px-6 bg-white">
        <div className="max-w-7xl mx-auto">
          <div className="grid md:grid-cols-2 lg:grid-cols-4 gap-8">
            {features.map((feature, idx) => (
              <motion.div 
                key={idx}
                initial={{ opacity: 0, y: 30 }}
                whileInView={{ opacity: 1, y: 0 }}
                viewport={{ once: true }}
                transition={{ delay: idx * 0.1 }}
                className="bg-brand-light p-8 rounded-3xl group hover:-translate-y-2 transition-all duration-300"
              >
                <div className="w-14 h-14 bg-brand-green/20 rounded-2xl flex items-center justify-center text-brand-green mb-6 group-hover:scale-110 transition-transform">
                  <feature.icon size={28} />
                </div>
                <h3 className="text-xl font-bold text-brand-dark mb-4">{feature.title}</h3>
                <p className="text-gray-600 leading-relaxed">{feature.description}</p>
              </motion.div>
            ))}
          </div>
        </div>
      </section>

      {/* Models Gallery */}
      <section className="py-20 px-6 bg-brand-light/50">
        <div className="max-w-7xl mx-auto">
          <div className="flex flex-col md:flex-row justify-between items-end mb-12 gap-6">
            <div>
              <h2 className="text-3xl md:text-5xl font-display font-bold text-brand-dark mb-4">
                {isMg ? <>Ireo karazana <span className="text-brand-green">Safidinareo tompoko</span></> : <>Une Sélection de nos <span className="text-brand-green">Modèles</span></>}
              </h2>
              <p className="text-gray-600 max-w-2xl text-lg">
                {isMg 
                  ? 'Ireo santionany amin’ny safidy mihoatra ny 20 karazana hanandratana avo ny bika aman’endrik’ireo tokotany, sady tsara tarehy no mateza indrindra, tompoko.'
                  : 'Découvrez un aperçu de nos 20+ designs disponibles pour magnifier vos sols extérieurs, alliant esthétique et robustesse certifiée.'}
              </p>
            </div>
          </div>

          <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-8">
            {models.map((model, idx) => (
              <motion.div 
                key={model.id}
                initial={{ opacity: 0, scale: 0.95 }}
                whileInView={{ opacity: 1, scale: 1 }}
                viewport={{ once: true }}
                transition={{ delay: idx * 0.1 }}
                className="bg-white rounded-[32px] overflow-hidden shadow-sm hover:shadow-xl transition-all group"
              >
                <div className="relative h-64 overflow-hidden">
                  <img src={model.img} alt={model.name} className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-700" />
                  <div className="absolute top-4 right-4 bg-white/90 backdrop-blur-sm px-3 py-1.5 rounded-full text-xs font-bold text-brand-dark flex items-center gap-1.5 shadow-lg">
                    <CheckCircle2 size={14} className="text-brand-green" />
                    {model.type}
                  </div>
                </div>
                <div className="p-8">
                  <div className="text-sm font-bold text-gray-400 uppercase tracking-wider mb-2">{model.color}</div>
                  <h3 className="text-2xl font-bold text-brand-dark mb-4">{model.name}</h3>
                  <Link to="/devis" className="inline-flex items-center gap-2 text-brand-green font-bold hover:gap-3 transition-all">
                    {isMg ? 'Hangataka santiona kely azafady tompoko' : 'Demander un échantillon'} <ArrowRight size={20} />
                  </Link>
                </div>
              </motion.div>
            ))}
          </div>
        </div>
      </section>

      {/* CTA */}
      <section className="py-20 px-6 bg-white">
        <div className="max-w-5xl mx-auto bg-brand-dark rounded-[40px] p-12 md:p-20 text-center relative overflow-hidden">
          <div className="absolute inset-0 bg-[url('https://images.unsplash.com/photo-1518099074172-2e47ee6cb394?auto=format&fit=crop&q=80&w=1200')] bg-cover bg-center opacity-10"></div>
          <div className="relative z-10">
            <h2 className="text-3xl md:text-5xl font-display font-bold text-white mb-6">
              {isMg ? <>Vonona handravaka ny <span className="text-brand-green">tokotaninareo ve tompoko</span> ?</> : <>Prêt à aménager votre <span className="text-brand-green">espace extérieur</span> ?</>}
            </h2>
            <p className="text-gray-300 mb-10 max-w-2xl mx-auto text-lg leading-relaxed">
              {isMg 
                ? 'Mifandraisa aminay tompoko hiresahana ny antsipirian’ny tetikasanareo sy hahazoana tombantomban’ny tetik’asa (estimate) miaraka amin’ny fametrahana azy avy hatrany, azafady tompoko.'
                : 'Contactez-nous pour découvrir l\'intégralité de notre catalogue de 20+ modèles de pavés auto-bloquants et obtenir un devis personnalisé incluant la pose experte.'}
            </p>
            <div className="flex flex-col sm:flex-row justify-center gap-4">
              <Link to="/devis" className="bg-brand-green text-brand-dark px-8 py-4 rounded-full font-bold text-lg hover:bg-white transition-colors">
                {isMg ? 'Tombantomban’ny Tetikasa Maimaim-poana Tompoko' : 'Devis Pavage Gratuit'}
              </Link>
            </div>
          </div>
        </div>
      </section>
    </div>
  );
}
