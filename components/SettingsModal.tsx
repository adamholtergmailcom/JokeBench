
import React, { useEffect, useState } from 'react';
import { NeoModal } from './ui/NeoModal';
import { NeoButton } from './ui/NeoButton';
import { BenchmarkConfig, OpenRouterModel, PromptType } from '../types';
import { fetchOpenRouterModels } from '../services/openRouterService';
import { PROMPT_VARIANTS } from '../constants';

interface SettingsModalProps {
  isOpen: boolean;
  onClose: () => void;
  config: BenchmarkConfig;
  apiKey: string;
  onSave: (config: BenchmarkConfig, apiKey: string) => void;
}

export const SettingsModal: React.FC<SettingsModalProps> = ({ isOpen, onClose, config, apiKey, onSave }) => {
  const [localConfig, setLocalConfig] = useState<BenchmarkConfig>(config);
  const [localApiKey, setLocalApiKey] = useState<string>(apiKey);
  const [availableModels, setAvailableModels] = useState<OpenRouterModel[]>([]);
  const [search, setSearch] = useState('');
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    if (isOpen) {
      setLocalConfig(config);
      setLocalApiKey(apiKey);
      setLoading(true);
      fetchOpenRouterModels()
        .then(models => {
            setAvailableModels(models.sort((a, b) => a.name.localeCompare(b.name)));
        })
        .finally(() => setLoading(false));
    }
  }, [isOpen]);

  const toggleModel = (modelId: string) => {
    setLocalConfig(prev => {
      const exists = prev.models.includes(modelId);
      if (exists) {
        return { ...prev, models: prev.models.filter(m => m !== modelId) };
      } else {
        return { ...prev, models: [...prev.models, modelId] };
      }
    });
  };

  const filteredModels = availableModels.filter(m => 
    m.name.toLowerCase().includes(search.toLowerCase()) || 
    m.id.toLowerCase().includes(search.toLowerCase())
  );

  return (
    <NeoModal isOpen={isOpen} onClose={onClose} title="Benchmark Configuration">
      <div className="space-y-6">

        {/* API Key Section */}
        <div className="bg-yellow-50 p-4 border-2 border-black">
            <label className="block font-mono font-bold text-sm mb-1">OPENROUTER API KEY (REQUIRED)</label>
            <input 
                type="password" 
                value={localApiKey}
                onChange={(e) => setLocalApiKey(e.target.value)}
                placeholder="sk-or-..."
                className="w-full border-2 border-black p-2 font-mono text-sm bg-white text-black placeholder-gray-400 focus:outline-none focus:ring-2 focus:ring-yellow-400"
            />
            <p className="text-[10px] font-mono mt-1 opacity-60">
                Your key is stored locally in your browser.
            </p>
        </div>
        
        {/* Core Settings */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          <div className="space-y-4">
             <div>
                <label className="block font-mono font-bold text-sm mb-1">PROMPT STYLE</label>
                <select 
                    value={localConfig.promptType}
                    onChange={(e) => setLocalConfig({...localConfig, promptType: e.target.value as PromptType})}
                    className="w-full border-2 border-black p-2 font-mono bg-white text-black focus:outline-none"
                >
                    {Object.keys(PROMPT_VARIANTS).map(k => (
                        <option key={k} value={k}>{k}</option>
                    ))}
                </select>
                <p className="text-[10px] font-mono opacity-50 mt-1 truncate">
                    "{PROMPT_VARIANTS[localConfig.promptType].replace('{N}', localConfig.jokesPerQuery.toString())}"
                </p>
             </div>

             <div>
                 <label className="block font-mono font-bold text-sm mb-1">JOKES PER QUERY (Max 50)</label>
                 <input 
                    type="number" 
                    min="1" 
                    max="50"
                    value={localConfig.jokesPerQuery}
                    onChange={(e) => setLocalConfig({...localConfig, jokesPerQuery: Math.min(50, Math.max(1, parseInt(e.target.value) || 20))})}
                    className="w-full border-2 border-black p-2 font-mono bg-white text-black focus:outline-none"
                 />
             </div>
          </div>

          <div className="space-y-4">
             <div>
                <label className="block font-mono font-bold text-sm mb-1">ITERATIONS PER MODEL</label>
                <input 
                    type="number" 
                    min="1" 
                    max="10"
                    value={localConfig.iterationsPerModel}
                    onChange={(e) => setLocalConfig({...localConfig, iterationsPerModel: parseInt(e.target.value) || 1})}
                    className="w-full border-2 border-black p-2 font-mono bg-white text-black focus:outline-none"
                />
             </div>
             
             <div>
                 <div className="flex justify-between">
                    <label className="block font-mono font-bold text-sm mb-1">TEMPERATURE</label>
                    <span className="font-mono text-sm">{localConfig.randomizeConfig ? 'RANDOM' : localConfig.temperature}</span>
                 </div>
                 <div className="flex items-center gap-4">
                     <input 
                        type="range" 
                        min="0" 
                        max="2" 
                        step="0.1"
                        disabled={localConfig.randomizeConfig}
                        value={localConfig.temperature}
                        onChange={(e) => setLocalConfig({...localConfig, temperature: parseFloat(e.target.value)})}
                        className="w-full h-2 bg-gray-200 rounded-lg appearance-none cursor-pointer border border-black"
                     />
                     <label className="flex items-center gap-2 font-mono text-xs whitespace-nowrap">
                        <input 
                            type="checkbox" 
                            checked={localConfig.randomizeConfig}
                            onChange={(e) => setLocalConfig({...localConfig, randomizeConfig: e.target.checked})}
                            className="w-4 h-4 border-2 border-black rounded-none bg-white"
                        />
                        RANDOMIZE
                     </label>
                 </div>
             </div>
          </div>
        </div>

        <hr className="border-black border-dashed" />

        {/* Models Selection */}
        <div className="space-y-4">
            <div className="flex justify-between items-end">
                <label className="block font-mono font-bold text-sm">SELECTED MODELS ({localConfig.models.length})</label>
                <button 
                    onClick={() => setLocalConfig({...localConfig, models: []})}
                    className="text-xs underline text-red-600 font-mono hover:text-red-800"
                >
                    CLEAR ALL
                </button>
            </div>
            
            {/* Selected Chips */}
            <div className="flex flex-wrap gap-2 mb-4">
                {localConfig.models.map(mid => (
                    <span key={mid} className="bg-black text-white px-2 py-1 text-xs font-mono flex items-center gap-2">
                        {mid}
                        <button onClick={() => toggleModel(mid)} className="hover:text-red-400 font-bold">×</button>
                    </span>
                ))}
                {localConfig.models.length === 0 && (
                    <span className="text-gray-400 text-xs font-mono italic">No models selected. Please select at least one.</span>
                )}
            </div>

            {/* Search */}
            <input 
                type="text" 
                placeholder="Search OpenRouter models..." 
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                className="w-full border-2 border-black p-2 font-mono text-sm bg-white text-black placeholder-gray-400 focus:outline-none"
            />

            {/* List */}
            <div className="border-2 border-black h-48 overflow-y-auto p-2 bg-gray-50 space-y-1">
                {loading ? (
                    <div className="text-center p-4 font-mono animate-pulse">Fetching available models...</div>
                ) : (
                    filteredModels.map(model => (
                        <div 
                            key={model.id} 
                            onClick={() => toggleModel(model.id)}
                            className={`p-2 font-mono text-xs cursor-pointer flex justify-between items-center hover:bg-gray-200 text-black ${localConfig.models.includes(model.id) ? 'bg-yellow-100 border border-black' : ''}`}
                        >
                            <span className="truncate mr-2 font-bold">{model.name}</span>
                            <span className="opacity-50 text-[10px]">{model.id}</span>
                        </div>
                    ))
                )}
                {!loading && filteredModels.length === 0 && (
                     <div className="text-center p-4 font-mono opacity-50">No models found matching "{search}"</div>
                )}
            </div>
        </div>

        <div className="pt-4 flex justify-end gap-4">
            <NeoButton variant="secondary" onClick={onClose}>CANCEL</NeoButton>
            <NeoButton onClick={() => onSave(localConfig, localApiKey)}>
                SAVE CONFIGURATION
            </NeoButton>
        </div>
      </div>
    </NeoModal>
  );
};
