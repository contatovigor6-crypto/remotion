import {Audio, Video} from '@remotion/media';
import {staticFile, Track} from 'remotion';
import {Legenda} from './Legenda';
import {Letreiro} from './Letreiro';

export const durationInFrames = 1639;

export const SuaVia = () => (
	<>
		<Track name="Planos">
			<Video
				name="00 Os olhos"
				src={staticFile('planos/p00_olhos.mp4')}
				from={0}
				durationInFrames={11}
				muted
			/>
			<Video
				name="01 Ivo no escuro"
				src={staticFile('planos/p01_escuro.mp4')}
				from={11}
				durationInFrames={113}
				muted
			/>
			<Video
				name="02 A lanterna procura"
				src={staticFile('planos/p02_lanterna.mp4')}
				from={124}
				durationInFrames={25}
				muted
			/>
			<Video
				name="03 CPF na nota?"
				src={staticFile('planos/p03_nota.mp4')}
				from={149}
				durationInFrames={76}
				muted
			/>
			<Video
				name="04 O mundo acabou"
				src={staticFile('planos/p04_mundo.mp4')}
				from={225}
				durationInFrames={61}
				muted
			/>
			<Video
				name="05 O sistema voltou"
				src={staticFile('planos/p05_sistema.mp4')}
				from={286}
				durationInFrames={81}
				muted
			/>
			<Video
				name="06 O braço"
				src={staticFile('planos/p06_braco.mp4')}
				from={367}
				durationInFrames={72}
				muted
			/>
			<Video
				name="07 O cadastro"
				src={staticFile('planos/p07_cadastro.mp4')}
				from={439}
				durationInFrames={71}
				muted
			/>
			<Video
				name="08 Não existe mais dinheiro"
				src={staticFile('planos/p08_dinheiro.mp4')}
				from={510}
				durationInFrames={69}
				muted
			/>
			<Video
				name="09 Então, parcela"
				src={staticFile('planos/p09_parcela.mp4')}
				from={579}
				durationInFrames={101}
				muted
			/>
			<Video
				name="10 Pancada na porta"
				src={staticFile('planos/p10_porta.mp4')}
				from={680}
				durationInFrames={25}
				muted
			/>
			<Video
				name="11 Fala baixo"
				src={staticFile('planos/p11_sussurro.mp4')}
				from={705}
				durationInFrames={78}
				muted
			/>
			<Video
				name="12 Caixa um"
				src={staticFile('planos/p12_microfone.mp4')}
				from={783}
				durationInFrames={70}
				muted
			/>
			<Video
				name="13 A rua inteira ouviu"
				src={staticFile('planos/p13_rua.mp4')}
				from={853}
				durationInFrames={43}
				muted
			/>
			<Video
				name="14 Anota"
				src={staticFile('planos/p14_anota.mp4')}
				from={896}
				durationInFrames={52}
				muted
			/>
			<Video
				name="15 Uma tecla por vez"
				src={staticFile('planos/p15_teclado.mp4')}
				from={948}
				durationInFrames={26}
				muted
			/>
			<Video
				name="16 A tela"
				src={staticFile('planos/p16_tela.mp4')}
				from={974}
				durationInFrames={41}
				muted
			/>
			<Video
				name="17 A matricial acorda"
				src={staticFile('planos/p17_impressora.mp4')}
				from={1015}
				durationInFrames={40}
				muted
			/>
			<Video
				name="18 Papel até a cintura"
				src={staticFile('planos/p18_papel.mp4')}
				from={1055}
				durationInFrames={96}
				muted
			/>
			<Video
				name="19 A horda arromba"
				src={staticFile('planos/p19_horda.mp4')}
				from={1151}
				durationInFrames={14}
				muted
			/>
			<Video
				name="19b O bote"
				src={staticFile('planos/p19b_bote.mp4')}
				from={1165}
				durationInFrames={9}
				muted
			/>
			<Video
				name="19c O grito"
				src={staticFile('planos/p19c_grito.mp4')}
				from={1174}
				durationInFrames={11}
				muted
			/>
			<Video
				name="20 Fila única"
				src={staticFile('planos/p20_ordem.mp4')}
				from={1185}
				durationInFrames={64}
				muted
			/>
			<Video
				name="21 A horda faz fila"
				src={staticFile('planos/p21_fila.mp4')}
				from={1249}
				durationInFrames={58}
				muted
			/>
			<Video
				name="22 Cê tá na fila?"
				src={staticFile('planos/p22_dois.mp4')}
				from={1307}
				durationInFrames={98}
				muted
			/>
			<Video
				name="23 E o meu curativo?"
				src={staticFile('planos/p23_curativo.mp4')}
				from={1405}
				durationInFrames={51}
				muted
			/>
			<Video
				name="24 Em falta"
				src={staticFile('planos/p24_falta.mp4')}
				from={1456}
				durationInFrames={92}
				muted
			/>
			<Video
				name="25 Sua via"
				src={staticFile('planos/p25_titulo.mp4')}
				from={1548}
				durationInFrames={91}
				muted
			/>
		</Track>
		<Track name="Letreiro">
			<Letreiro
				name="214 dias depois do fim do mundo."
				from={13}
				durationInFrames={55}
				style={{top: 146}}
			>
				214 dias depois do fim do mundo.
			</Letreiro>
		</Track>
		<Track name="Legendas">
			<Legenda
				name="Marlene: Cê… pê… éfe…"
				from={1}
				durationInFrames={74}
				style={{fontStyle: 'italic'}}
			>
				Cê… pê… éfe…
			</Legenda>
			<Legenda
				name="Ivo: Que ótimo."
				from={75}
				durationInFrames={29}
				style={{fontStyle: 'normal'}}
			>
				Que ótimo.
			</Legenda>
			<Legenda
				name="Ivo: Latim."
				from={104}
				durationInFrames={20}
				style={{fontStyle: 'normal'}}
			>
				Latim.
			</Legenda>
			<Legenda
				name="Marlene: CPF na nota, senhor?"
				from={180}
				durationInFrames={45}
				style={{fontStyle: 'normal'}}
			>
				CPF na nota, senhor?
			</Legenda>
			<Legenda
				name="Ivo: Moça… O mundo acabou."
				from={232}
				durationInFrames={54}
				style={{fontStyle: 'normal'}}
			>
				Moça… O mundo acabou.
			</Legenda>
			<Legenda
				name="Marlene: Acabou, sim."
				from={286}
				durationInFrames={40}
				style={{fontStyle: 'normal'}}
			>
				Acabou, sim.
			</Legenda>
			<Legenda
				name="Marlene: Mas o sistema voltou."
				from={330}
				durationInFrames={37}
				style={{fontStyle: 'normal'}}
			>
				Mas o sistema voltou.
			</Legenda>
			<Legenda
				name="Ivo: Eu tô sangrando."
				from={367}
				durationInFrames={32}
				style={{fontStyle: 'normal'}}
			>
				Eu tô sangrando.
			</Legenda>
			<Legenda
				name="Ivo: Eu só quero um curativo."
				from={399}
				durationInFrames={40}
				style={{fontStyle: 'normal'}}
			>
				Eu só quero um curativo.
			</Legenda>
			<Legenda
				name="Marlene: Com cadastro, sai pela metade do preço."
				from={439}
				durationInFrames={71}
				style={{fontStyle: 'normal'}}
			>
				Com cadastro, sai pela metade do preço.
			</Legenda>
			<Legenda
				name="Ivo: Moça… não existe mais dinheiro."
				from={510}
				durationInFrames={69}
				style={{fontStyle: 'normal'}}
			>
				Moça… não existe mais dinheiro.
			</Legenda>
			<Legenda
				name="Marlene: Então, parcela."
				from={600}
				durationInFrames={46}
				style={{fontStyle: 'normal'}}
			>
				Então, parcela.
			</Legenda>
			<Legenda
				name="Marlene: Sem juros."
				from={651}
				durationInFrames={29}
				style={{fontStyle: 'normal'}}
			>
				Sem juros.
			</Legenda>
			<Legenda
				name="Ivo: Fala baixo!"
				from={705}
				durationInFrames={34}
				style={{fontStyle: 'normal'}}
			>
				Fala baixo!
			</Legenda>
			<Legenda
				name="Ivo: Eles tão lá fora."
				from={739}
				durationInFrames={44}
				style={{fontStyle: 'normal'}}
			>
				Eles tão lá fora.
			</Legenda>
			<Legenda
				name="Marlene: CADASTRO NO CAIXA UM!"
				from={797}
				durationInFrames={56}
				style={{fontStyle: 'normal'}}
			>
				CADASTRO NO CAIXA UM!
			</Legenda>
			<Legenda
				name="Ivo: Tá!"
				from={896}
				durationInFrames={11}
				style={{fontStyle: 'normal'}}
			>
				Tá!
			</Legenda>
			<Legenda
				name="Ivo: Tá bom."
				from={907}
				durationInFrames={15}
				style={{fontStyle: 'normal'}}
			>
				Tá bom.
			</Legenda>
			<Legenda
				name="Ivo: Anota."
				from={922}
				durationInFrames={26}
				style={{fontStyle: 'normal'}}
			>
				Anota.
			</Legenda>
			<Legenda
				name="Marlene: E-mail?"
				from={959}
				durationInFrames={15}
				style={{fontStyle: 'normal'}}
			>
				E-mail?
			</Legenda>
			<Legenda
				name="Ivo: Quantos metros tem isso?!"
				from={1061}
				durationInFrames={44}
				style={{fontStyle: 'normal', bottom: 905}}
			>
				Quantos metros tem isso?!
			</Legenda>
			<Legenda
				name="Marlene: São os cupons, senhor."
				from={1105}
				durationInFrames={42}
				style={{fontStyle: 'normal', bottom: 345}}
			>
				São os cupons, senhor.
			</Legenda>
			<Legenda
				name="Marlene: Fila única, por gentileza."
				from={1196}
				durationInFrames={53}
				style={{fontStyle: 'normal'}}
			>
				Fila única, por gentileza.
			</Legenda>
			<Legenda
				name="O da fila: Com licença…"
				from={1279}
				durationInFrames={33}
				style={{fontStyle: 'normal'}}
			>
				Com licença…
			</Legenda>
			<Legenda
				name="O da fila: Cê tá na fila?"
				from={1312}
				durationInFrames={44}
				style={{fontStyle: 'normal'}}
			>
				Cê tá na fila?
			</Legenda>
			<Legenda
				name="Ivo: Tô."
				from={1369}
				durationInFrames={19}
				style={{fontStyle: 'normal'}}
			>
				Tô.
			</Legenda>
			<Legenda
				name="Marlene: Próximo!"
				from={1391}
				durationInFrames={24}
				style={{fontStyle: 'normal'}}
			>
				Próximo!
			</Legenda>
			<Legenda
				name="Ivo: E o meu curativo?"
				from={1415}
				durationInFrames={41}
				style={{fontStyle: 'normal'}}
			>
				E o meu curativo?
			</Legenda>
			<Legenda
				name="Marlene: Em falta, senhor."
				from={1479}
				durationInFrames={35}
				style={{fontStyle: 'normal'}}
			>
				Em falta, senhor.
			</Legenda>
			<Legenda
				name="Marlene: Quer a sua via?"
				from={1523}
				durationInFrames={25}
				style={{fontStyle: 'normal'}}
			>
				Quer a sua via?
			</Legenda>
			<Legenda
				name="Ivo: Não precisa."
				from={1548}
				durationInFrames={30}
				style={{fontStyle: 'normal'}}
			>
				Não precisa.
			</Legenda>
			<Legenda
				name="Marlene: Próximo!"
				from={1615}
				durationInFrames={24}
				style={{fontStyle: 'normal'}}
			>
				Próximo!
			</Legenda>
		</Track>
		<Track name="Voz da Marlene">
			<Audio
				name="Cê… pê… éfe…"
				src={staticFile('som/voz_m_cpf.wav')}
				from={2}
				durationInFrames={129}
				volume={1.0}
			/>
			<Audio
				name="CPF na nota, senhor?"
				src={staticFile('som/voz_m_nota.wav')}
				from={181}
				durationInFrames={53}
				volume={1.0}
			/>
			<Audio
				name="Acabou, sim."
				src={staticFile('som/voz_m_acabou.wav')}
				from={287}
				durationInFrames={44}
				volume={1.0}
			/>
			<Audio
				name="Mas o sistema voltou."
				src={staticFile('som/voz_m_sistema.wav')}
				from={331}
				durationInFrames={47}
				volume={1.0}
			/>
			<Audio
				name="Com cadastro, sai pela metade do preço."
				src={staticFile('som/voz_m_cadastro.wav')}
				from={440}
				durationInFrames={83}
				volume={1.0}
			/>
			<Audio
				name="Então, parcela."
				src={staticFile('som/voz_m_parcela.wav')}
				from={601}
				durationInFrames={51}
				volume={1.0}
			/>
			<Audio
				name="Sem juros."
				src={staticFile('som/voz_m_juros.wav')}
				from={652}
				durationInFrames={39}
				volume={1.0}
			/>
			<Audio
				name="CADASTRO NO CAIXA UM!"
				src={staticFile('som/voz_m_caixa.wav')}
				from={798}
				durationInFrames={55}
				volume={1.0}
			/>
			<Audio
				name="E-mail?"
				src={staticFile('som/voz_m_email.wav')}
				from={960}
				durationInFrames={28}
				volume={1.0}
			/>
			<Audio
				name="São os cupons, senhor."
				src={staticFile('som/voz_m_cupons.wav')}
				from={1105}
				durationInFrames={52}
				volume={1.0}
			/>
			<Audio
				name="Fila única, por gentileza."
				src={staticFile('som/voz_m_fila.wav')}
				from={1197}
				durationInFrames={64}
				volume={1.0}
			/>
			<Audio
				name="Próximo!"
				src={staticFile('som/voz_m_proximo_p22.wav')}
				from={1392}
				durationInFrames={54}
				volume={1.0}
			/>
			<Audio
				name="Em falta, senhor."
				src={staticFile('som/voz_m_falta.wav')}
				from={1480}
				durationInFrames={43}
				volume={1.0}
			/>
			<Audio
				name="Quer a sua via?"
				src={staticFile('som/voz_m_via.wav')}
				from={1524}
				durationInFrames={38}
				volume={1.0}
			/>
			<Audio
				name="Próximo!"
				src={staticFile('som/voz_m_proximo_p25.wav')}
				from={1616}
				durationInFrames={23}
				volume={1.0}
			/>
		</Track>
		<Track name="Voz do Ivo">
			<Audio
				name="Que ótimo."
				src={staticFile('som/voz_i_otimo.wav')}
				from={76}
				durationInFrames={29}
				volume={1.0}
			/>
			<Audio
				name="Latim."
				src={staticFile('som/voz_i_latim.wav')}
				from={105}
				durationInFrames={33}
				volume={1.0}
			/>
			<Audio
				name="Moça… O mundo acabou."
				src={staticFile('som/voz_i_mundo.wav')}
				from={233}
				durationInFrames={68}
				volume={1.0}
			/>
			<Audio
				name="Eu tô sangrando."
				src={staticFile('som/voz_i_sangrando.wav')}
				from={368}
				durationInFrames={31}
				volume={1.0}
			/>
			<Audio
				name="Eu só quero um curativo."
				src={staticFile('som/voz_i_curat.wav')}
				from={399}
				durationInFrames={53}
				volume={1.0}
			/>
			<Audio
				name="Moça… não existe mais dinheiro."
				src={staticFile('som/voz_i_dinheiro.wav')}
				from={511}
				durationInFrames={81}
				volume={1.0}
			/>
			<Audio
				name="Fala baixo!"
				src={staticFile('som/voz_i_fala.wav')}
				from={706}
				durationInFrames={34}
				volume={1.0}
			/>
			<Audio
				name="Eles tão lá fora."
				src={staticFile('som/voz_i_ta_la.wav')}
				from={740}
				durationInFrames={53}
				volume={1.0}
			/>
			<Audio
				name="Tá!"
				src={staticFile('som/voz_i_ta.wav')}
				from={897}
				durationInFrames={11}
				volume={1.0}
			/>
			<Audio
				name="Tá bom."
				src={staticFile('som/voz_i_tabom.wav')}
				from={908}
				durationInFrames={15}
				volume={1.0}
			/>
			<Audio
				name="Anota."
				src={staticFile('som/voz_i_anota.wav')}
				from={923}
				durationInFrames={39}
				volume={1.0}
			/>
			<Audio
				name="Quantos metros tem isso?!"
				src={staticFile('som/voz_i_metros.wav')}
				from={1061}
				durationInFrames={58}
				volume={1.0}
			/>
			<Audio
				name="Tô."
				src={staticFile('som/voz_i_to.wav')}
				from={1370}
				durationInFrames={27}
				volume={1.0}
			/>
			<Audio
				name="E o meu curativo?"
				src={staticFile('som/voz_i_curativo.wav')}
				from={1416}
				durationInFrames={53}
				volume={1.0}
			/>
			<Audio
				name="Não precisa."
				src={staticFile('som/voz_i_precisa.wav')}
				from={1548}
				durationInFrames={27}
				volume={1.0}
			/>
		</Track>
		<Track name="Voz do zumbi">
			<Audio
				name="Com licença…"
				src={staticFile('som/voz_z_licenca.wav')}
				from={1280}
				durationInFrames={33}
				volume={1.0}
			/>
			<Audio
				name="Cê tá na fila?"
				src={staticFile('som/voz_z_fila.wav')}
				from={1313}
				durationInFrames={52}
				volume={1.0}
			/>
		</Track>
		<Track name="Música">
			<Audio
				name="Bossa no alto-falante do forro"
				src={staticFile('som/mus_bossa_1.wav')}
				from={177}
				durationInFrames={530}
				volume={1.0}
			/>
			<Audio
				name="Tensão começa"
				src={staticFile('som/mus_tensao_1.wav')}
				from={785}
				durationInFrames={78}
				volume={1.0}
			/>
			<Audio
				name="Tensão sobe até o corte"
				src={staticFile('som/mus_tensao_2.wav')}
				from={896}
				durationInFrames={289}
				volume={1.0}
			/>
			<Audio
				name="Bossa volta, tímida"
				src={staticFile('som/mus_bossa_2.wav')}
				from={1261}
				durationInFrames={311}
				volume={1.0}
			/>
			<Audio
				name="Bossa aberta: vira a trilha do filme"
				src={staticFile('som/mus_bossa_cheia.wav')}
				from={1575}
				durationInFrames={64}
				volume={1.0}
			/>
		</Track>
		<Track name="Chuva">
			<Audio
				name="Chuva lá fora"
				src={staticFile('som/amb_chuva_1.wav')}
				from={0}
				durationInFrames={853}
				volume={1.0}
			/>
			<Audio
				name="Chuva na rua"
				src={staticFile('som/amb_chuva_rua.wav')}
				from={853}
				durationInFrames={43}
				volume={1.0}
			/>
			<Audio
				name="Chuva lá fora"
				src={staticFile('som/amb_chuva_2.wav')}
				from={896}
				durationInFrames={289}
				volume={1.0}
			/>
			<Audio
				name="Chuva pela porta aberta"
				src={staticFile('som/amb_chuva_3.wav')}
				from={1216}
				durationInFrames={356}
				volume={1.0}
			/>
		</Track>
		<Track name="Ambiente">
			<Audio
				name="Drone grave"
				src={staticFile('som/amb_drone.wav')}
				from={0}
				durationInFrames={153}
				volume={1.0}
			/>
			<Audio
				name="Lâmpada zumbindo"
				src={staticFile('som/amb_lampada_1.wav')}
				from={171}
				durationInFrames={525}
				volume={1.0}
			/>
			<Audio
				name="Lâmpada de volta"
				src={staticFile('som/amb_lampada_2.wav')}
				from={783}
				durationInFrames={70}
				volume={1.0}
			/>
			<Audio
				name="Lâmpada zumbindo"
				src={staticFile('som/amb_lampada_3.wav')}
				from={896}
				durationInFrames={289}
				volume={1.0}
			/>
			<Audio
				name="Lâmpada no silêncio"
				src={staticFile('som/amb_lampada_4.wav')}
				from={1199}
				durationInFrames={373}
				volume={1.0}
			/>
		</Track>
		<Track name="Ambiente B">
			<Audio
				name="Gemidos atrás da porta"
				src={staticFile('som/amb_gemidos.wav')}
				from={680}
				durationInFrames={106}
				volume={1.0}
			/>
			<Audio
				name="A horda chegando"
				src={staticFile('som/amb_horda_chega.wav')}
				from={896}
				durationInFrames={255}
				volume={1.0}
			/>
			<Audio
				name="Pés arrastando para a fila"
				src={staticFile('som/amb_pes.wav')}
				from={1249}
				durationInFrames={55}
				volume={1.0}
			/>
		</Track>
		<Track name="Ambiente C">
			<Audio
				name="Alto-falante aberto"
				src={staticFile('som/amb_microfone.wav')}
				from={785}
				durationInFrames={68}
				volume={1.0}
			/>
			<Audio
				name="Monitor de tubo"
				src={staticFile('som/amb_monitor.wav')}
				from={974}
				durationInFrames={41}
				volume={1.0}
			/>
		</Track>
		<Track name="Efeitos A">
			<Audio
				name="Eco de “Próximo!” (emenda com o fim)"
				src={staticFile('som/fx_eco_proximo.wav')}
				from={0}
				durationInFrames={16}
				volume={1.0}
			/>
			<Audio
				name="Trovão muito longe"
				src={staticFile('som/fx_trovao_longe.wav')}
				from={48}
				durationInFrames={142}
				volume={1.0}
			/>
			<Audio
				name="O computador pensa"
				src={staticFile('som/fx_computador.wav')}
				from={582}
				durationInFrames={20}
				volume={1.0}
			/>
			<Audio
				name="Pancada 1 na porta"
				src={staticFile('som/fx_pancada_1.wav')}
				from={676}
				durationInFrames={39}
				volume={1.0}
			/>
			<Audio
				name="Pancada surda, longe"
				src={staticFile('som/fx_pancada_longe.wav')}
				from={745}
				durationInFrames={29}
				volume={1.0}
			/>
			<Audio
				name="Lâmpada volta"
				src={staticFile('som/fx_lampada_volta.wav')}
				from={782}
				durationInFrames={27}
				volume={1.0}
			/>
			<Audio
				name="“…CAIXA UM!” ecoa na rua"
				src={staticFile('som/fx_eco_rua.wav')}
				from={853}
				durationInFrames={25}
				volume={1.0}
			/>
			<Audio
				name="Um pescoço atrasado"
				src={staticFile('som/fx_pescoco_atrasado.wav')}
				from={878}
				durationInFrames={15}
				volume={1.0}
			/>
			<Audio
				name="Tecla"
				src={staticFile('som/fx_tecla_1.wav')}
				from={952}
				durationInFrames={23}
				volume={1.0}
			/>
			<Audio
				name="Tecla"
				src={staticFile('som/fx_tecla_3.wav')}
				from={979}
				durationInFrames={22}
				volume={1.0}
			/>
			<Audio
				name="Impressora matricial"
				src={staticFile('som/fx_impressora.wav')}
				from={1015}
				durationInFrames={170}
				volume={1.0}
			/>
			<Audio
				name="Campainha do balcão"
				src={staticFile('som/fx_campainha.wav')}
				from={1388}
				durationInFrames={77}
				volume={1.0}
			/>
			<Audio
				name="Tecla"
				src={staticFile('som/fx_tecla_6.wav')}
				from={1467}
				durationInFrames={23}
				volume={1.0}
			/>
			<Audio
				name="A impressora imprime assim mesmo"
				src={staticFile('som/fx_impressora_titulo.wav')}
				from={1575}
				durationInFrames={55}
				volume={1.0}
			/>
		</Track>
		<Track name="Efeitos B">
			<Audio
				name="A luz morre"
				src={staticFile('som/fx_luz_morre.wav')}
				from={0}
				durationInFrames={22}
				volume={1.0}
			/>
			<Audio
				name="Subida para o susto"
				src={staticFile('som/fx_subida.wav')}
				from={121}
				durationInFrames={32}
				volume={1.0}
			/>
			<Audio
				name="Lâmpada tentando acender"
				src={staticFile('som/fx_lampada_acende.wav')}
				from={171}
				durationInFrames={32}
				volume={1.0}
			/>
			<Audio
				name="Bipe do terminal"
				src={staticFile('som/fx_bipe.wav')}
				from={596}
				durationInFrames={10}
				volume={1.0}
			/>
			<Audio
				name="Pancada 2 na porta"
				src={staticFile('som/fx_pancada_2.wav')}
				from={682}
				durationInFrames={42}
				volume={1.0}
			/>
			<Audio
				name="Microfone abre: microfonia"
				src={staticFile('som/fx_microfonia.wav')}
				from={785}
				durationInFrames={28}
				volume={1.0}
			/>
			<Audio
				name="Todos os pescoços estalam juntos"
				src={staticFile('som/fx_pescocos.wav')}
				from={859}
				durationInFrames={16}
				volume={1.0}
			/>
			<Audio
				name="Tecla"
				src={staticFile('som/fx_tecla_2.wav')}
				from={967}
				durationInFrames={23}
				volume={1.0}
			/>
			<Audio
				name="Tecla"
				src={staticFile('som/fx_tecla_4.wav')}
				from={996}
				durationInFrames={22}
				volume={1.0}
			/>
			<Audio
				name="A porta arromba"
				src={staticFile('som/fx_arromba.wav')}
				from={1149}
				durationInFrames={36}
				volume={1.0}
			/>
			<Audio
				name="Tecla"
				src={staticFile('som/fx_tecla_5.wav')}
				from={1460}
				durationInFrames={23}
				volume={1.0}
			/>
			<Audio
				name="Rasga a via do cliente"
				src={staticFile('som/fx_rasga.wav')}
				from={1606}
				durationInFrames={19}
				volume={1.0}
			/>
		</Track>
		<Track name="Efeitos C">
			<Audio
				name="Clique da lanterna"
				src={staticFile('som/fx_lanterna.wav')}
				from={12}
				durationInFrames={23}
				volume={1.0}
			/>
			<Audio
				name="Pano e lanterna"
				src={staticFile('som/fx_pano.wav')}
				from={124}
				durationInFrames={29}
				volume={1.0}
			/>
			<Audio
				name="Pancada 3 na porta"
				src={staticFile('som/fx_pancada_3.wav')}
				from={691}
				durationInFrames={48}
				volume={1.0}
			/>
			<Audio
				name="Raio e trovão"
				src={staticFile('som/fx_trovao.wav')}
				from={861}
				durationInFrames={17}
				volume={1.0}
			/>
			<Audio
				name="Chapa rasgando e batendo"
				src={staticFile('som/fx_chapa.wav')}
				from={1151}
				durationInFrames={34}
				volume={1.0}
			/>
			<Audio
				name="Campainha"
				src={staticFile('som/fx_campainha_titulo.wav')}
				from={1611}
				durationInFrames={28}
				volume={1.0}
			/>
		</Track>
		<Track name="Efeitos D">
			<Audio
				name="Susto"
				src={staticFile('som/fx_susto.wav')}
				from={151}
				durationInFrames={58}
				volume={1.0}
			/>
			<Audio
				name="A lâmpada apaga"
				src={staticFile('som/fx_lampada_apaga.wav')}
				from={693}
				durationInFrames={19}
				volume={1.0}
			/>
			<Audio
				name="Rugido da horda"
				src={staticFile('som/fx_rugido.wav')}
				from={1152}
				durationInFrames={33}
				volume={1.0}
			/>
		</Track>
		<Track name="Efeitos E">
			<Audio
				name="O bote na câmera"
				src={staticFile('som/fx_bote.wav')}
				from={1160}
				durationInFrames={16}
				volume={1.0}
			/>
		</Track>
		<Track name="Efeitos F">
			<Audio
				name="O grito na lente"
				src={staticFile('som/fx_grito.wav')}
				from={1173}
				durationInFrames={12}
				volume={1.0}
			/>
		</Track>
	</>
);
