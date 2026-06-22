import { useState, useEffect } from 'react';
import { motion } from 'motion/react';
import { User, FileText, Clock, MessageSquare, Settings, LogOut, Layout, CheckCircle2, AlertCircle, LogIn, Download } from 'lucide-react';
import { clsx, type ClassValue } from 'clsx';
import { twMerge } from 'tailwind-merge';
import { db, auth, signOut, handleFirestoreError, OperationType, signInWithPopup, googleProvider } from '../firebase';
import { collection, query, where, onSnapshot } from 'firebase/firestore';
import { useAuth } from '../App';
import { Link } from 'react-router-dom';

function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs));
}

const projects = [
  { id: 1, title: "Villa Horizon", status: "En cours", progress: 65, lastUpdate: "Il y a 2 jours" },
  { id: 2, title: "Aménagement Jardin", status: "Terminé", progress: 100, lastUpdate: "Il y a 1 mois" },
];

const quotes = [
  { id: "DEV-2024-001", date: "15/03/2024", amount: "150.000.000 Ar", status: "Accepté" },
  { id: "DEV-2024-002", date: "20/03/2024", amount: "45.000.000 Ar", status: "En attente" },
];

export default function ClientSpace() {
  const { user, isAuthReady } = useAuth();
  const [userProjects, setUserProjects] = useState<any[]>([]);
  const [userQuotes, setUserQuotes] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (!user) {
      setLoading(false);
      return;
    }

    const quotesPath = 'quotes';
    const projectsPath = 'projects';

    const qQuotes = query(collection(db, quotesPath), where('userId', '==', user.uid));
    const qProjects = query(collection(db, projectsPath), where('userId', '==', user.uid));

    const unsubscribeQuotes = onSnapshot(qQuotes, (snapshot) => {
      const quotesData = snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() }));
      setUserQuotes(quotesData);
      setLoading(false);
    }, (error) => {
      handleFirestoreError(error, OperationType.GET, quotesPath);
    });

    const unsubscribeProjects = onSnapshot(qProjects, (snapshot) => {
      const projectsData = snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() }));
      setUserProjects(projectsData);
    }, (error) => {
      handleFirestoreError(error, OperationType.GET, projectsPath);
    });

    return () => {
      unsubscribeQuotes();
      unsubscribeProjects();
    };
  }, [user]);

  const handleLogin = async () => {
    try {
      await signInWithPopup(auth, googleProvider);
    } catch (error) {
      console.error("Login failed", error);
    }
  };

  const handleLogout = async () => {
    try {
      await signOut(auth);
    } catch (error) {
      console.error("Logout failed", error);
    }
  };

  if (!isAuthReady || (loading && user)) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-brand-light">
        <div className="w-12 h-12 border-4 border-brand-green border-t-transparent rounded-full animate-spin"></div>
      </div>
    );
  }

  if (!user) {
    return (
      <div className="pt-32 pb-24 px-6 bg-brand-light min-h-screen flex items-center justify-center">
        <div className="max-w-md w-full bg-white p-12 rounded-[40px] shadow-2xl text-center border border-black/5">
          <div className="w-20 h-20 bg-brand-green/20 rounded-full flex items-center justify-center mx-auto mb-8">
            <User size={40} className="text-brand-green" />
          </div>
          <h2 className="text-3xl font-display font-bold text-brand-dark mb-4">Espace Client</h2>
          <p className="text-gray-500 mb-10">Connectez-vous pour accéder à vos projets, devis et messages personnalisés.</p>
          <button
            onClick={handleLogin}
            className="w-full bg-brand-dark text-white py-4 rounded-full font-bold flex items-center justify-center gap-3 hover:bg-brand-green hover:text-brand-dark transition-all cursor-pointer"
          >
            Se connecter avec Google <LogIn size={20} />
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="pt-32 pb-24 px-6 bg-brand-light min-h-screen" id="client-space-hero">
      <div className="max-w-7xl mx-auto">
        <div className="flex flex-col lg:flex-row gap-8">
          {/* Sidebar */}
          <aside className="w-full lg:w-80 space-y-6">
            <div className="bg-brand-dark rounded-[32px] p-8 text-white">
              <div className="flex items-center gap-4 mb-8">
                <div className="w-16 h-16 bg-brand-green rounded-2xl flex items-center justify-center text-brand-dark font-bold text-2xl overflow-hidden">
                  {user.photoURL ? (
                    <img src={user.photoURL || undefined} alt={user.displayName || ''} className="w-full h-full object-cover" referrerPolicy="no-referrer" />
                  ) : (
                    user.displayName?.charAt(0) || 'U'
                  )}
                </div>
                <div>
                  <h2 className="font-display font-bold text-lg leading-none truncate max-w-[150px]">{user.displayName}</h2>
                  <span className="text-brand-green text-xs font-bold uppercase tracking-widest">Client</span>
                </div>
              </div>
              <nav className="space-y-2">
                {[
                  { icon: Layout, label: "Tableau de bord", active: true },
                  { icon: FileText, label: "Mes Devis", active: false },
                  { icon: MessageSquare, label: "Messages", active: false },
                  { icon: Settings, label: "Paramètres", active: false },
                ].map((item, i) => (
                  <button
                    key={i}
                    className={cn(
                      "w-full flex items-center gap-4 px-6 py-4 rounded-2xl font-bold text-sm transition-all",
                      item.active ? "bg-brand-green text-brand-dark" : "text-gray-400 hover:bg-white/5 hover:text-white"
                    )}
                  >
                    <item.icon size={20} />
                    {item.label}
                  </button>
                ))}
                <button 
                  onClick={handleLogout}
                  className="w-full flex items-center gap-4 px-6 py-4 rounded-2xl font-bold text-sm text-red-400 hover:bg-red-400/10 transition-all mt-8"
                >
                  <LogOut size={20} />
                  Déconnexion
                </button>
              </nav>
            </div>

            <div className="bg-white rounded-[32px] p-8 border border-black/5 shadow-xl">
              <h3 className="font-display font-bold text-brand-dark mb-6">Besoin d'aide ?</h3>
              <p className="text-gray-500 text-sm mb-6">Votre conseiller dédié est disponible pour répondre à toutes vos questions.</p>
              <button className="w-full bg-brand-light text-brand-dark py-4 rounded-2xl font-bold text-sm hover:bg-brand-green transition-all">
                Contacter mon conseiller
              </button>
            </div>
          </aside>

          {/* Main Content */}
          <main className="flex-grow space-y-8">
            {/* Stats */}
            <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
              {[
                { label: "Projets actifs", value: userProjects.length.toString(), icon: Layout, color: "text-brand-green" },
                { label: "Devis en attente", value: userQuotes.filter(q => q.status === 'pending').length.toString(), icon: FileText, color: "text-blue-400" },
                { label: "Messages non lus", value: "0", icon: MessageSquare, color: "text-purple-400" },
              ].map((stat, i) => (
                <div key={i} className="bg-white rounded-[32px] p-8 border border-black/5 shadow-xl flex items-center justify-between">
                  <div>
                    <span className="text-xs font-bold uppercase tracking-widest text-gray-400 block mb-1">{stat.label}</span>
                    <span className="text-3xl font-display font-bold text-brand-dark">{stat.value}</span>
                  </div>
                  <div className={cn("w-12 h-12 rounded-xl bg-brand-light flex items-center justify-center", stat.color)}>
                    <stat.icon size={24} />
                  </div>
                </div>
              ))}
            </div>

            {/* Projects */}
            <div className="bg-white rounded-[40px] p-8 md:p-12 border border-black/5 shadow-xl">
              <div className="flex items-center justify-between mb-10">
                <h2 className="text-2xl font-display font-bold text-brand-dark">Suivi de mes projets</h2>
                <button className="text-brand-green font-bold text-sm hover:underline">Voir tout</button>
              </div>
              <div className="space-y-8">
                {userProjects.length > 0 ? userProjects.map((project) => (
                  <div key={project.id} className="space-y-4">
                    <div className="flex items-center justify-between">
                      <div>
                        <h3 className="font-bold text-brand-dark">{project.title}</h3>
                        <span className="text-xs text-gray-400 flex items-center gap-2">
                          <Clock size={12} /> Mise à jour : {project.lastUpdate?.toDate?.()?.toLocaleDateString() || 'Récemment'}
                        </span>
                      </div>
                      <span className={cn(
                        "px-4 py-1.5 rounded-full text-[10px] font-bold uppercase tracking-widest",
                        project.status === "Terminé" ? "bg-green-100 text-green-600" : "bg-brand-green/20 text-brand-green"
                      )}>
                        {project.status}
                      </span>
                    </div>
                    <div className="relative h-2 bg-brand-light rounded-full overflow-hidden">
                      <motion.div
                        initial={{ width: 0 }}
                        animate={{ width: `${project.progress}%` }}
                        transition={{ duration: 1, delay: 0.5 }}
                        className="absolute inset-0 bg-brand-green rounded-full"
                      />
                    </div>
                    <div className="flex justify-between text-[10px] font-bold text-gray-400 uppercase tracking-widest">
                      <span>Progression</span>
                      <span>{project.progress}%</span>
                    </div>
                  </div>
                )) : (
                  <div className="text-center py-10 text-gray-400">
                    <p>Aucun projet en cours pour le moment.</p>
                  </div>
                )}
              </div>
            </div>

            {/* Quotes */}
            <div className="bg-white rounded-[40px] p-8 md:p-12 border border-black/5 shadow-xl">
              <h2 className="text-2xl font-display font-bold text-brand-dark mb-10">Historique des devis</h2>
              <div className="overflow-x-auto">
                <table className="w-full">
                  <thead>
                    <tr className="text-left border-b border-black/5">
                      <th className="pb-6 text-xs font-bold uppercase tracking-widest text-gray-400">Projet</th>
                      <th className="pb-6 text-xs font-bold uppercase tracking-widest text-gray-400">Date</th>
                      <th className="pb-6 text-xs font-bold uppercase tracking-widest text-gray-400">Montant</th>
                      <th className="pb-6 text-xs font-bold uppercase tracking-widest text-gray-400">Statut</th>
                      <th className="pb-6 text-xs font-bold uppercase tracking-widest text-gray-400">Action</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-black/5">
                    {userQuotes.length > 0 ? userQuotes.map((quote) => (
                      <tr key={quote.id} className="group">
                        <td className="py-6 font-bold text-brand-dark capitalize">{quote.projectType}</td>
                        <td className="py-6 text-sm text-gray-500">{quote.createdAt?.toDate?.()?.toLocaleDateString() || 'N/A'}</td>
                        <td className="py-6 font-bold text-brand-dark">{quote.totalPrice?.toLocaleString()} Ar</td>
                        <td className="py-6">
                          <span className={cn(
                            "inline-flex items-center gap-2 px-3 py-1 rounded-full text-[10px] font-bold uppercase tracking-widest",
                            quote.status === "accepted" ? "bg-green-100 text-green-600" : 
                            quote.status === "pending" ? "bg-yellow-100 text-yellow-600" : "bg-gray-100 text-gray-600"
                          )}>
                            {quote.status === "accepted" ? <CheckCircle2 size={12} /> : <AlertCircle size={12} />}
                            {quote.status === 'accepted' ? 'Accepté' : quote.status === 'pending' ? 'En attente' : quote.status}
                          </span>
                        </td>
                        <td className="py-6">
                          <button className="text-brand-green font-bold text-xs hover:underline flex items-center gap-1">
                            <Download size={14} /> PDF
                          </button>
                        </td>
                      </tr>
                    )) : (
                      <tr>
                        <td colSpan={5} className="py-10 text-center text-gray-400">Aucun devis trouvé.</td>
                      </tr>
                    )}
                  </tbody>
                </table>
              </div>
            </div>
          </main>
        </div>
      </div>
    </div>
  );
}
