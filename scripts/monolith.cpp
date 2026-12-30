#include <cassert>
// Deryabin Studio 2.0 | Vitrine. Build against the unmodified reference-engine.
#include "studio.cpp"

// Ruled ceramic surface. The two edges meet in a quiet reading area.
V ceramic(F u, F v, bool portrait) {
    F x = u - .5f, y = v - .5f;
    F bend = .17f * sinf(3.9f*y + .7f) - .22f*y;
    F d = x + bend * (portrait ? .62f : 1.f);
    F edge = abs(d) + .36f*y*y;
    F gain = smooth(.12f,.46f,abs(x)) * (portrait ? .67f : 1.f);
    F phase = (edge-.315f) * (portrait ? 29.f : 43.f);
    F i = floorf(phase), t = phase-i;
    F groove = smooth(-3.f,2.f,phase) * smooth(11.f,6.f,phase);
    F slope = .21f*cosf(d*12) - groove*(.14f*sinf(t*TAU) + .6f*expf(-sq((t-.79f)*10)));
    V n = V{slope*(d>0?1.f:-1.f), slope*(.66f*cosf(y*3.9f+.7f)-.22f+.72f*y), 1}.unit();
    V silk = shade({1080*u,1920*v,0},n,V{218,219,218},1);
    F light = sat((silk.x+silk.y+silk.z)/765.f);
    F fold = smooth(.22f,.36f,edge)*smooth(.63f,.38f,edge);
    F occlusion = groove*(17.f*expf(-sq((t-.79f)*10)) - 8.f*expf(-sq((t-.57f)*6)));
    F value = 250.f + gain*(38*(light-.72f) - 25*fold - occlusion + 9*cosf(31*edge));
    V paperColor{value-.6f, value, value+.3f};
    F copper = smooth(.082f,.012f,abs(phase-1.79f)) * smooth(.18f,.45f,abs(x));
    return mix(paperColor, mix(V{216,123,50},V{255,192,114},sat(light)),copper*.83f);
}
int main(int argc,char** argv){
    if(argc!=4) return 2;
    W=atoi(argv[1]); H=atoi(argv[2]);
    ofstream out(argv[3],ios::binary);
    out<<"P6\n"<<W<<" "<<H<<"\n255\n";
    for(int y=0;y<H;y++) for(int x=0;x<W;x++){
        V c=ceramic((x+.5f)/W,(y+.5f)/H,H>W);
        for(F a:{c.x,c.y,c.z}) out.put(char(clamp(int(a+.5f),0,255)));
    }
    return out.good()?0:1;
}
